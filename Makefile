db-run:
	docker-compose up -d db

be-run:
	python manage.py runserver

be-makemigrations:
	python manage.py makemigrations

be-migrate:
	python manage.py migrate

be-generate-schema:
	python manage.py spectacular --file schema.yml

fe-run:
	cd frontend && npm run dev && cd ..

fe-generate-api:
	cd frontend && npm run generate:api && cd ..

run:
	docker-compose up -d db
	python manage.py runserver
	cd frontend && npm run dev && cd ..

generate-api:
	python manage.py spectacular --file schema.yml
	cd frontend && npm run generate:api && cd ..
