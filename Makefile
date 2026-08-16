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
	cd frontend && npm run dev && cd ..

fe-generate-api:
	cd frontend && npm run generate:api && cd ..

generate-api:
	python backend/manage.py spectacular --file schema.yml
	cd frontend && npm run generate:api && cd ..
