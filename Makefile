db-run:
	docker-compose up -d db

be-run:
	python backend/manage.py runserver

be-makemigrations:
	python backend/manage.py makemigrations

be-migrate:
	python backend/manage.py migrate

be-generate-schema:
	python backend/manage.py spectacular --file schema.yml

fe-run:
	npm --prefix frontend run dev

fe-generate-api:
	npm --prefix frontend run generate:api

generate-api:
	$(MAKE) be-generate-schema
	$(MAKE) fe-generate-api
