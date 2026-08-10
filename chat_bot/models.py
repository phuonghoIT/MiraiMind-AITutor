from django.db import models
from django.conf import settings

# Create your models here.

class Conversation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name='conversations',
        null=True, blank=True, # this is my intention, to allow conversations without a user (for anonymous users), this will be fixed later when we implement user authentication
    )
    title = models.CharField(max_length=255, default="New Conversation")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'conversations'  # Đặt tên bảng chính xác trong Postgres
        ordering = ['-updated_at']   # Sắp xếp cuộc hội thoại mới nhất lên đầu

    def __str__(self):
        return f"{self.title} ({self.id})"


class Message(models.Model):
    # Định nghĩa các vai trò (role) của tin nhắn
    ROLE_CHOICES = [
        ('user', 'User'),
        ('assistant', 'Assistant'),
        ('system', 'System'),
    ]

    conversation = models.ForeignKey(
        Conversation, 
        on_delete=models.CASCADE,  # Xóa conversation thì tự động xóa tất cả messages thuộc về nó
        related_name='messages'    # Cho phép lấy danh sách tin nhắn từ conversation: conv.messages.all()
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'messages'       # Đặt tên bảng chính xác trong Postgres
        ordering = ['created_at']   # Sắp xếp tin nhắn theo thứ tự thời gian gửi

    def __str__(self):
        return f"[{self.role}] {self.content[:30]}..."