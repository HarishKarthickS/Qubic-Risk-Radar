"""Run only against a disposable PostgreSQL database, e.g. the CI service."""
import os
import subprocess
import psycopg2

url = os.environ["MIGRATION_TEST_DATABASE_URL"]
os.environ["DATABASE_URL"] = url

def migrate(*args):
    subprocess.run(["alembic", *args], check=True)

migrate("upgrade", "head")
migrate("downgrade", "003_add_onboarding")
with psycopg2.connect(url) as connection:
    with connection.cursor() as cursor:
        cursor.execute("""INSERT INTO incidents (id, title, severity, type, first_seen_at, last_seen_at)
            VALUES ('00000000-0000-0000-0000-000000000001', 'Preserve this incident', 'INFO', 'Transfer', now(), now())""")
        cursor.execute("""INSERT INTO normalized_events (id, timestamp)
            VALUES ('00000000-0000-0000-0000-000000000002', now())""")
        cursor.execute("""INSERT INTO incident_events (incident_id, normalized_event_id)
            VALUES ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002')""")

for command in (("upgrade", "head"), ("downgrade", "003_add_onboarding"), ("upgrade", "head")):
    migrate(*command)
    with psycopg2.connect(url) as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT title FROM incidents WHERE id = '00000000-0000-0000-0000-000000000001'")
            assert cursor.fetchone() == ("Preserve this incident",)
            cursor.execute("SELECT count(*) FROM incident_events")
            assert cursor.fetchone() == (1,)
print("Fresh migrations and incident/evidence preservation passed on PostgreSQL.")
