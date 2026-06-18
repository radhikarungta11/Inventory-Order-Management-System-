from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..config import get_settings
from ..database import get_db

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("", response_model=schemas.DashboardStats)
def get_stats(db: Session = Depends(get_db)):
    threshold = get_settings().low_stock_threshold
    return schemas.DashboardStats(
        total_products=db.query(models.Product).count(),
        total_customers=db.query(models.Customer).count(),
        total_orders=db.query(models.Order).count(),
        low_stock_products=db.query(models.Product)
        .filter(models.Product.quantity <= threshold)
        .count(),
        low_stock_threshold=threshold,
    )
