from rest_framework.routers import DefaultRouter

from .views import LearningNoteViewSet


router = DefaultRouter()

router.register(
    'learning-notes',
    LearningNoteViewSet,
    basename='learning-note',
)

urlpatterns = router.urls
