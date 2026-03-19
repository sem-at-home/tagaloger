#!/bin/bash
set -e

echo "Installing root dependencies..."
npm install

echo "Installing and building client..."
cd client && npm install && npm run build && cd ..

echo "Installing and building server..."
cd server && npm install && npm run build && cd ..

echo "Starting server..."
node server/dist/index.js
