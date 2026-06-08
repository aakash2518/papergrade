#!/bin/bash
# Deploy Python Evaluation Server to VPS
# Run this script on your VPS after cloning the repo

set -e

echo "🚀 Deploying Pariksh Yantra Evaluation Server..."

# Install Python if not present
if ! command -v python3 &> /dev/null; then
    echo "Installing Python..."
    sudo apt update
    sudo apt install -y python3 python3-pip python3-venv
fi

# Install LibreOffice for PDF conversion
if ! command -v libreoffice &> /dev/null; then
    echo "Installing LibreOffice for PDF conversion..."
    sudo apt install -y libreoffice
fi

# Create virtual environment
cd "$(dirname "$0")"
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create downloads directory
mkdir -p downloads

echo "✅ Installation complete!"
echo ""
echo "To run the server manually:"
echo "  source venv/bin/activate"
echo "  gunicorn -w 2 -b 0.0.0.0:5000 evaluation_server:app"
echo ""
echo "To run as a service, copy the systemd file:"
echo "  sudo cp pariksh-yantra.service /etc/systemd/system/"
echo "  sudo systemctl daemon-reload"
echo "  sudo systemctl enable pariksh-yantra"
echo "  sudo systemctl start pariksh-yantra"
