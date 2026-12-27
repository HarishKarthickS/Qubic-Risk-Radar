import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiClient, requestError } from '../api/client'

export default function VerifyEmailPage() {
    const [params] = useSearchParams()
    const token = params.get('token')
    const [state, setState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
    const [message, setMessage] = useState('')

    async function verifyEmail() {
        setState('loading')
        try {
            const { data } = await apiClient.get<{ message: string }>('/auth/verify-email', { params: { token } })
            setMessage(data.message)
            setState('success')
        } catch (error) {
            setMessage(requestError(error, 'Email verification failed. Please try again.'))
            setState('error')
        }
    }

    return (
        <div className="auth-screen">
            <section className="auth-card">
                <h1>Verify your email</h1>
                {message && <p role={state === 'error' ? 'alert' : 'status'}>{message}</p>}
                {!token && <p>This verification link is missing its token.</p>}
                {token && state !== 'success' && (
                    <button type="button" className="primary-btn" disabled={state === 'loading'} onClick={() => void verifyEmail()}>
                        {state === 'loading' ? 'Verifying…' : 'Verify email'}
                    </button>
                )}
                <p><Link to="/login">Go to sign in</Link></p>
            </section>
        </div>
    )
}
