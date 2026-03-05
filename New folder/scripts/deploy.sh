#!/bin/bash

# Real Estate Backend Deployment Script
# This script helps deploy the application to production

set -e

echo "🚀 Starting Real Estate Backend Deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js version 18+ is required. Current version: $(node --version)"
    exit 1
fi

print_status "Node.js version check passed: $(node --version)"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed. Please install npm first."
    exit 1
fi

# Install dependencies
print_status "Installing dependencies..."
npm ci --production

# Check if .env file exists
if [ ! -f ".env" ]; then
    print_warning ".env file not found. Copying from .env.example..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        print_warning "Please configure your .env file with proper values before running the application."
    else
        print_error ".env.example file not found. Please create .env file manually."
        exit 1
    fi
fi

# Build the application
print_status "Building the application..."
npm run build

# Check if build was successful
if [ ! -d "dist" ]; then
    print_error "Build failed. dist directory not found."
    exit 1
fi

print_status "Build completed successfully."

# Create logs directory if it doesn't exist
if [ ! -d "logs" ]; then
    print_status "Creating logs directory..."
    mkdir -p logs
fi

# Set proper permissions for logs directory
chmod 755 logs

# Check environment variables
print_status "Checking environment configuration..."

# Required environment variables
REQUIRED_VARS=(
    "FIREBASE_PROJECT_ID"
    "FIREBASE_PRIVATE_KEY"
    "FIREBASE_CLIENT_EMAIL"
    "CLOUDINARY_CLOUD_NAME"
    "CLOUDINARY_API_KEY"
    "CLOUDINARY_API_SECRET"
    "DEEPSEEK_API_KEY"
    "JWT_SECRET"
)

MISSING_VARS=()

for var in "${REQUIRED_VARS[@]}"; do
    if [ -z "${!var}" ]; then
        MISSING_VARS+=("$var")
    fi
done

if [ ${#MISSING_VARS[@]} -ne 0 ]; then
    print_error "Missing required environment variables:"
    for var in "${MISSING_VARS[@]}"; do
        echo "  - $var"
    done
    print_error "Please configure these variables in your .env file."
    exit 1
fi

print_status "Environment configuration check passed."

# Test the application
print_status "Testing the application..."
timeout 30s npm start &
SERVER_PID=$!

# Wait for server to start
sleep 5

# Check if server is running
if kill -0 $SERVER_PID 2>/dev/null; then
    print_status "Server started successfully."
    
    # Test health endpoint
    if command -v curl &> /dev/null; then
        HEALTH_CHECK=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${PORT:-3000}/health || echo "000")
        if [ "$HEALTH_CHECK" = "200" ]; then
            print_status "Health check passed."
        else
            print_warning "Health check failed with status: $HEALTH_CHECK"
        fi
    else
        print_warning "curl not available. Skipping health check."
    fi
    
    # Stop test server
    kill $SERVER_PID
    wait $SERVER_PID 2>/dev/null || true
else
    print_error "Server failed to start."
    exit 1
fi

print_status "Application test completed successfully."

# Create systemd service file (optional)
if command -v systemctl &> /dev/null; then
    print_status "Creating systemd service file..."
    
    SERVICE_FILE="/etc/systemd/system/real-estate-backend.service"
    CURRENT_DIR=$(pwd)
    CURRENT_USER=$(whoami)
    
    sudo tee $SERVICE_FILE > /dev/null <<EOF
[Unit]
Description=Real Estate Backend
After=network.target

[Service]
Type=simple
User=$CURRENT_USER
WorkingDirectory=$CURRENT_DIR
Environment=NODE_ENV=production
ExecStart=/usr/bin/node $CURRENT_DIR/dist/index.js
Restart=always
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=real-estate-backend

[Install]
WantedBy=multi-user.target
EOF

    print_status "Systemd service file created at $SERVICE_FILE"
    print_status "To start the service: sudo systemctl start real-estate-backend"
    print_status "To enable auto-start: sudo systemctl enable real-estate-backend"
fi

# Create PM2 ecosystem file (alternative process manager)
print_status "Creating PM2 ecosystem file..."
cat > ecosystem.config.js <<EOF
module.exports = {
  apps: [{
    name: 'real-estate-backend',
    script: './dist/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: process.env.PORT || 3000
    },
    error_file: './logs/pm2-error.log',
    out_file: './logs/pm2-out.log',
    log_file: './logs/pm2-combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};
EOF

print_status "PM2 ecosystem file created."
print_status "To start with PM2: pm2 start ecosystem.config.js"

# Final instructions
echo ""
print_status "🎉 Deployment completed successfully!"
echo ""
echo "Next steps:"
echo "1. Configure your .env file with proper values"
echo "2. Start the application using one of these methods:"
echo "   - Direct: npm start"
echo "   - PM2: pm2 start ecosystem.config.js"
echo "   - Systemd: sudo systemctl start real-estate-backend"
echo ""
echo "3. Check application status:"
echo "   - Health: curl http://localhost:${PORT:-3000}/health"
echo "   - Info: curl http://localhost:${PORT:-3000}/"
echo ""
print_status "Happy coding! 🚀"