from fastapi import APIRouter

router = APIRouter()

@router.get("/health")
def health_check():
    return{
        "status":"healthy",
        "application":"OpsPilot",
        "message":"OpsPilot is running smoothly",
    }