#!/bin/sh
# Wipes the database volume and rebuilds everything (fixes "password authentication failed").
docker compose down -v --remove-orphans && docker compose up --build
