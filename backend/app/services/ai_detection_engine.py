import asyncio
import json
import time
import logging
from uuid import UUID
from google import genai
from typing import Dict, Any, Optional, List, Literal
from pydantic import BaseModel, Field
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.config import settings
from app.models.ai_detection import AIDetection
from app.models.event import NormalizedEvent

logger = logging.getLogger(__name__)

class DetectionAnalysis(BaseModel):
    anomaly_score: float = Field(ge=0, le=1, allow_inf_nan=False)
    confidence: float = Field(ge=0, le=1, allow_inf_nan=False)
    severity: Literal['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO']
    category: Literal['WhaleActivity', 'SecurityThreat', 'ExchangeFlow', 'UnusualPattern', 'NormalActivity']
    summary: str = Field(min_length=1, max_length=2000)
    detailed_analysis: Optional[str] = None
    sub_categories: List[str] = Field(default_factory=list)
    patterns: List[str] = Field(default_factory=list)
    risk_factors: List[str] = Field(default_factory=list)
    recommendations: List[str] = Field(default_factory=list)
    related_addresses: List[str] = Field(default_factory=list)

class AIDetectionEngine:
    def __init__(self):
        if not settings.GEMINI_API_KEY or not settings.GEMINI_MODEL:
            logger.warning("Set GEMINI_API_KEY and GEMINI_MODEL to enable AI detection")
            self.enabled = False
            return
        
        try:
            self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
            self.enabled = settings.ENABLE_AI_DETECTION
            logger.info(f"AI Detection Engine initialized with model: {settings.GEMINI_MODEL}")
        except Exception as e:
            logger.error(f"Failed to initialize AI Engine: {e}")
            self.enabled = False
    
    async def analyze_event(
        self,
        event: NormalizedEvent,
        db: AsyncSession,
        user_id: UUID,
    ) -> Optional[AIDetection]:
        if not self.enabled:
            return None
        
        existing = await db.execute(
            select(AIDetection).where(AIDetection.event_id == event.id)
        )
        detection = existing.scalar_one_or_none()
        if detection:
            return detection
        
        try:
            start_time = time.time()
            prompt = self._build_detection_prompt(event)
            response = await asyncio.to_thread(
                self.client.models.generate_content,
                model=settings.GEMINI_MODEL,
                contents=prompt,
            )
            analysis = self._parse_response(response.text)
            
            processing_time = int((time.time() - start_time) * 1000)
            
            detection = AIDetection(
                event_id=event.id,
                user_id=user_id,
                anomaly_score=analysis['anomaly_score'],
                severity=analysis['severity'],
                confidence=analysis['confidence'],
                primary_category=analysis['category'],
                sub_categories=analysis.get('sub_categories'),
                scope=self._determine_scope(event, analysis),
                summary=analysis['summary'],
                detailed_analysis=analysis.get('detailed_analysis'),
                detected_patterns=analysis.get('patterns', []),
                risk_factors=analysis.get('risk_factors', []),
                recommendations=analysis.get('recommendations', []),
                related_addresses=analysis.get('related_addresses', []),
                model_version=settings.GEMINI_MODEL,
                processing_time_ms=processing_time
            )
            
            async with db.begin_nested():
                db.add(detection)
                await db.flush()
            
            return detection
            
        except Exception as e:
            logger.error(f"AI analysis failed for event {event.id}: {str(e)}")
            return None
    
    def _build_detection_prompt(self, event: NormalizedEvent) -> str:
        event_data = event.metadata_json or {}
        return f"""Analyze this Qubic blockchain event:
Type: {event.event_name}
From: {event.from_address}
To: {event.to_address}
Amount: {event.amount} {event.token_symbol}
Data: {json.dumps(event_data)}

Respond ONLY with JSON:
{{
  "anomaly_score": <float 0-1>,
  "severity": "<CRITICAL|HIGH|MEDIUM|LOW|INFO>",
  "confidence": <float 0-1>,
  "category": "<WhaleActivity|SecurityThreat|ExchangeFlow|UnusualPattern|NormalActivity>",
  "sub_categories": [],
  "summary": "...",
  "detailed_analysis": "...",
  "patterns": [],
  "risk_factors": [],
  "recommendations": [],
  "related_addresses": []
}}"""

    def _parse_response(self, response_text: str) -> Dict[str, Any]:
        text = response_text.strip()
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        # Invalid provider output must not fabricate a medium-severity detection.
        return DetectionAnalysis.model_validate(json.loads(text)).model_dump()
    
    def _determine_scope(self, event: NormalizedEvent, analysis: Dict[str, Any]) -> str:
        if event.to_address and len(event.to_address) > 40:
            return 'protocol'
        return 'wallet'

ai_detection_engine = AIDetectionEngine()
