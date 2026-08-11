.PHONY: help pip-compile pip-sync

help:
	@echo "Python / pip targets:"
	@echo "  make pip-compile     - compile Python requirements.in -> requirements.txt"
	@echo "  make pip-sync        - sync Python environment from requirements.txt + requirements-dev.txt"

pip-compile:
	pip-compile requirements.in -o requirements.txt
	pip-compile requirements-dev.in -o requirements-dev.txt

pip-sync:
	pip-sync requirements.txt requirements-dev.txt
