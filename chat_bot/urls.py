from django.urls import path
from .views import ConversationListCreateView  

urlpatterns = [
    # endpoint: /api/chat/conversations/
    path('conversations/', ConversationListCreateView.as_view(), name='create_list_conversations'),
]