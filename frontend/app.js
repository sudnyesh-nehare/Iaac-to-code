// app.js - Main application logic
const app = {
    state: {
        resources: [],
        connections: [],
        terraformCode: '',
        selectedResource: null,
        isDeploying: false
    },

    init() {
        console.log('InfraSync AI Initialized');
        
        // Initialize LocalStack manager
        if (typeof localStackManager !== 'undefined') {
            localStackManager.init();
        }
        
        // Load default Terraform code
        this.loadDefaultCode();
        
        // Parse and render initial diagram
        this.parseTerraformCode(this.state.terraformCode);
        
        // Setup event listeners
        this.setupEventListeners();
        
        console.log('App ready');
    },
    
    loadDefaultCode() {
        // Default Terraform code for LocalStack
        const defaultCode = `terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = "us-east-1"
  
  # LocalStack Configuration
  access_key                  = "test"
  secret_key                  = "test"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
  
  endpoints {
    ec2        = "http://localhost:4566"
    s3         = "http://localhost:4566"
    rds        = "http://localhost:4566"
    dynamodb   = "http://localhost:4566"
    lambda     = "http://localhost:4566"
    apigateway = "http://localhost:4566"
    iam        = "http://localhost:4566"
    cloudwatch = "http://localhost:4566"
  }
}

# Example VPC
resource "aws_vpc" "main" {
  cidr_block = "10.0.0.0/16"
  
  tags = {
    Name = "main-vpc"
  }
}

# Example S3 Bucket
resource "aws_s3_bucket" "data" {
  bucket = "my-data-bucket-\${random_id.suffix.hex}"
  
  tags = {
    Name = "data-bucket"
  }
}

resource "random_id" "suffix" {
  byte_length = 8
}`;
        
        document.getElementById('terraform-editor').value = defaultCode;
        this.state.terraformCode = defaultCode;
    },
    
    parseTerraformCode(code) {
        // Parse Terraform code and create diagram
        this.clearDiagram();
        this.state.terraformCode = code;
        
        // Simple parser - in real app, use a proper HCL parser
        const resources = this.extractResources(code);
        this.state.resources = resources;
        
        // Create diagram nodes
        this.renderDiagram();
        
        console.log(`Parsed ${resources.length} resources`);
    },
    
    extractResources(code) {
        const resources = [];
        const resourceRegex = /resource\s+"([^"]+)"\s+"([^"]+)"\s*{([^}]+(?:{[^}]*}[^}]*)*)}/g;
        let match;
        let index = 0;
        
        while ((match = resourceRegex.exec(code)) !== null) {
            const [_, type, name] = match;
            
            resources.push({
                id: `res_${type}_${name}`,
                type: `aws_${type}`,
                name: name,
                x: 100 + (index % 3) * 250,
                y: 100 + Math.floor(index / 3) * 200,
                status: 'pending'
            });
            
            index++;
        }
        
        return resources;
    },
    
    renderDiagram() {
        const diagramLayer = document.getElementById('diagram-layer');
        diagramLayer.innerHTML = '';
        
        this.state.resources.forEach(resource => {
            const node = document.createElement('div');
            node.className = 'resource-node';
            node.id = resource.id;
            node.style.left = `${resource.x}px`;
            node.style.top = `${resource.y}px`;
            
            // Get icon based on resource type
            let icon = 'box';
            if (resource.type.includes('vpc')) icon = 'cloud';
            if (resource.type.includes('s3')) icon = 'hard-drive';
            if (resource.type.includes('instance')) icon = 'server';
            if (resource.type.includes('security_group')) icon = 'shield';
            if (resource.type.includes('db')) icon = 'database';
            
            node.innerHTML = `
                <div class="flex items-center gap-2 mb-2">
                    <i data-lucide="${icon}" class="w-5 h-5"></i>
                    <div class="font-bold text-xs">${resource.name}</div>
                </div>
                <div class="text-[10px] text-gray-600">${resource.type.replace('aws_', '')}</div>
                <div class="text-[8px] mt-2 px-2 py-1 bg-gray-100 rounded">${resource.status}</div>
            `;
            
            // Make draggable
            node.addEventListener('mousedown', (e) => this.startDrag(e, resource.id));
            
            diagramLayer.appendChild(node);
        });
        
        lucide.createIcons();
    },
    
    startDrag(e, resourceId) {
        e.preventDefault();
        const node = document.getElementById(resourceId);
        const resource = this.state.resources.find(r => r.id === resourceId);
        
        let startX = e.clientX;
        let startY = e.clientY;
        let origX = resource.x;
        let origY = resource.y;
        
        const onMove = (moveEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;
            resource.x = origX + dx;
            resource.y = origY + dy;
            node.style.left = `${resource.x}px`;
            node.style.top = `${resource.y}px`;
        };
        
        const onUp = () => {
            document.removeEventListener('mousemove', onMove);
            document.removeEventListener('mouseup', onUp);
        };
        
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
    },
    
    deployToLocalStack() {
        if (this.state.isDeploying) return;
        
        this.state.isDeploying = true;
        console.log('Deploying to LocalStack...');
        
        // Get Terraform code
        const code = document.getElementById('terraform-editor').value;
        
        // Call LocalStack manager
        if (typeof localStackManager !== 'undefined') {
            localStackManager.deployTerraform(code);
        }
        
        this.state.isDeploying = false;
    },
    
    clearDiagram() {
        this.state.resources = [];
        this.state.connections = [];
        const diagramLayer = document.getElementById('diagram-layer');
        diagramLayer.innerHTML = '';
    },
    
    setupEventListeners() {
        // Auto-parse when code changes (with debounce)
        let parseTimeout;
        document.getElementById('terraform-editor').addEventListener('input', (e) => {
            clearTimeout(parseTimeout);
            parseTimeout = setTimeout(() => {
                this.parseTerraformCode(e.target.value);
            }, 1000);
        });
        
        // Deploy button
        const deployBtn = document.getElementById('deploy-btn');
        if (deployBtn) {
            deployBtn.addEventListener('click', () => this.deployToLocalStack());
        }
        
        // Clear button
        const clearBtn = document.getElementById('clear-btn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                document.getElementById('terraform-editor').value = '';
                this.clearDiagram();
            });
        }
    },
    
    switchTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('[data-tab]').forEach(tab => {
            tab.classList.add('hidden');
        });
        
        // Show selected tab
        document.getElementById(`tab-${tabName}`).classList.remove('hidden');
    }
};

// Initialize when page loads
window.addEventListener('DOMContentLoaded', () => {
    app.init();
});