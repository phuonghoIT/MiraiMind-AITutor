#from django.shortcuts import render

# Create your views here.

from rest_framework import viewsets

from .models import LearningNote
from .serializers import LearningNoteSerializer


class LearningNoteViewSet(viewsets.ModelViewSet):
    queryset = LearningNote.objects.all()
    serializer_class = LearningNoteSerializer
