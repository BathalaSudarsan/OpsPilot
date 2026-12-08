
from sqlalchemy import Column, Integer, String, Text, DateTime
from datetime import datetime, timezone

from app.database import Base


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(500), nullable=False)
    severity = Column(String(20), nullable=False, index=True)
    occurrences = Column(Integer, default=1)
    status = Column(String(30), default="Open")
    possible_causes = Column(Text, nullable=True)
    recommended_actions = Column(Text, nullable=True)
    created_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc)
    )
