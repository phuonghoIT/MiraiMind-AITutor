from django.conf import settings
from django.db import models

# Create your models here.


class Conversation(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='conversations',
        null=True,
        blank=True,  # this is my intention, to allow conversations without a user (for anonymous users), this will be fixed later when we implement user authentication
    )
    title = models.CharField(max_length=255, default='New Conversation')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    summary = models.TextField(blank=True, default='')
    summarized_until_message_id = models.PositiveBigIntegerField(
        null=True,
        blank=True,
    )

    class Meta:
        db_table = 'conversations'
        ordering = ('-updated_at',)

    def __str__(self):
        return f'{self.title} ({self.id})'


class Message(models.Model):
    # Define the role choices for the message sender
    ROLE_CHOICES = (
        ('user', 'User'),
        ('assistant', 'Assistant'),
        ('system', 'System'),
    )

    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,  # Delete messages if the conversation is deleted
        related_name='messages',  # Allow fetching message list from conversation: conv.messages.all()
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'messages'  # Set the exact table name in Postgres
        ordering = ('created_at',)  # Order messages by creation time

    def __str__(self):
        return f'[{self.role}] {self.content[:30]}...'
