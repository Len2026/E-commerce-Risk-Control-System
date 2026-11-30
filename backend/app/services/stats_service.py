"""运营态势大盘指标聚合。"""

from datetime import datetime, timedelta

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.entities import RiskEvent, RuleHit


def _bucket_config(hours: int) -> tuple[timedelta, str]:
    """统计粒度：短窗口按 5 分钟，长窗口按小时。"""
    if hours <= 2:
        return timedelta(minutes=5), "%H:%M"
    return timedelta(hours=1), "%m-%d %H:00"


def dashboard_summary(db: Session, hours: int = 24) -> dict:
    """聚合 KPI、趋势、风险分布、规则排行与最近事件。"""
    end = datetime.now()
    start = end - timedelta(hours=hours)

    rows = (
        db.query(
            RiskEvent.created_at,
            RiskEvent.decision,
            RiskEvent.risk_level,
            RiskEvent.amount,
        )
        .filter(RiskEvent.created_at >= start)
        .all()
    )

    total = len(rows)
    pass_count = sum(1 for r in rows if r.decision == "Pass")
    review_count = sum(1 for r in rows if r.decision == "Review")
    reject_count = sum(1 for r in rows if r.decision == "Reject")
    # 拦截率按百分比返回（0~100，保留两位小数）
    block_rate = round(reject_count / total * 100, 2) if total else 0.0
    # 预估挽回资损：被拦截事件的金额之和
    saved_amount = round(sum(float(r.amount or 0) for r in rows if r.decision == "Reject"), 2)

    risk_distribution = {
        "low": sum(1 for r in rows if r.risk_level == "low"),
        "medium": sum(1 for r in rows if r.risk_level == "medium"),
        "high": sum(1 for r in rows if r.risk_level == "high"),
    }

    # 趋势：先构造完整时间桶，再填充统计，保证前端折线连续
    step, time_format = _bucket_config(hours)
    if hours <= 2:
        cursor = start.replace(second=0, microsecond=0)
        cursor -= timedelta(minutes=cursor.minute % 5)
    else:
        cursor = start.replace(minute=0, second=0, microsecond=0)

    buckets: dict[str, dict] = {}
    order: list[str] = []
    while cursor <= end:
        label = cursor.strftime(time_format)
        buckets[label] = {"time": label, "total": 0, "blocked": 0}
        order.append(label)
        cursor += step

    for row in rows:
        label = row.created_at.strftime(time_format)
        if label in buckets:
            buckets[label]["total"] += 1
            if row.decision == "Reject":
                buckets[label]["blocked"] += 1

    trend = []
    for label in order:
        item = buckets[label]
        blocked = item["blocked"]
        item["block_rate"] = round(blocked / item["total"] * 100, 2) if item["total"] else 0.0
        trend.append(item)

    # 规则命中排行：仅统计窗口内事件产生的命中
    ranking_rows = (
        db.query(
            RuleHit.rule_code,
            RuleHit.rule_name,
            func.count().label("cnt"),
            func.sum(RuleHit.score).label("score_sum"),
        )
        .join(RiskEvent, RiskEvent.event_id == RuleHit.event_id)
        .filter(RiskEvent.created_at >= start)
        .group_by(RuleHit.rule_code, RuleHit.rule_name)
        .order_by(func.count().desc())
        .limit(10)
        .all()
    )
    rule_ranking = [
        {
            "code": code,
            "name": name,
            "count": int(count),
            "score_sum": int(score_sum or 0),
        }
        for code, name, count, score_sum in ranking_rows
    ]

    recent = db.query(RiskEvent).order_by(RiskEvent.created_at.desc()).limit(10).all()
    recent_events = [
        {
            "event_id": e.event_id,
            "event_type": e.event_type,
            "user_id": e.user_id,
            "score": e.score,
            "risk_level": e.risk_level,
            "decision": e.decision,
            "created_at": e.created_at,
        }
        for e in recent
    ]

    return {
        "total_events": total,
        "pass_count": pass_count,
        "review_count": review_count,
        "reject_count": reject_count,
        "block_rate": block_rate,
        "saved_amount": saved_amount,
        "trend": trend,
        "risk_distribution": risk_distribution,
        "rule_ranking": rule_ranking,
        "recent_events": recent_events,
    }
