from django.db import models
from pgvector.django import VectorField

from backend.config.constants import EMBEDDING_DIMENSIONS


class LearningNote(models.Model):
    title = models.CharField(max_length=255, default='New Learning Note')
    content = models.TextField()
    embedding = VectorField(dimensions=EMBEDDING_DIMENSIONS, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    conversation = models.OneToOneField(
        'chat_bot.Conversation',
        on_delete=models.CASCADE,
        related_name='learning_note',
    )

    class Meta:
        db_table = 'learning_notes'
        ordering = ('-created_at',)

    def __str__(self):
        return f'{self.title} ({self.id})'
