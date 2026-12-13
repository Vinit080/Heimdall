"""No global application context. Sessions are released between tasks."""

import os
from sqlalchemy.exc import OperationalError
from app import create_app, celery
from app.soc.maintenance import sweep

app = create_app(os.environ.get("FLASK_CONFIG", "development"))
celery.conf.update(
    broker_url=os.environ["REDIS_URL"],
    accept_content=["json"],
    task_serializer="json",
    worker_prefetch_multiplier=1,
    task_ignore_result=True,
    beat_schedule={
        "endpoint-health": {"task": "heimdall.endpoint_health", "schedule": 60.0}
    },
)


@celery.task(
    name="heimdall.endpoint_health",
    autoretry_for=(OperationalError,),
    retry_backoff=True,
    retry_jitter=True,
    max_retries=3,
    soft_time_limit=30,
    time_limit=45,
)
def check_endpoints():
    with app.app_context():
        return sweep()
