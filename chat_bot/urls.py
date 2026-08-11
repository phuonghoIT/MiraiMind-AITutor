from django.urls import path
from .views import ConversationListCreateView, DetailConversationsView

urlpatterns = [
    # endpoint: /api/chat/conversations/
    path(
        'conversations/',
        ConversationListCreateView.as_view(),
        name='create_list_conversations',
    ),
    path(
        'conversations/<int:conversation_id>/',
        DetailConversationsView.as_view(),
        name='detail_conversation',
    ),
]
