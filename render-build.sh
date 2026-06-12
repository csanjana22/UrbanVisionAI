#!/usr/bin/env bash
# exit on error
set -o errexit

# Install Node dependencies
npm run install:all

# Create python virtual environment
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
