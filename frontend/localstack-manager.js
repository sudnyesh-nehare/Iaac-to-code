// localstack-manager.js - LocalStack integration
const localStackManager = {
    endpoint: 'http://localhost:4566',
    isConnected: false,
    
    init() {
        console.log('LocalStack Manager Initializing...');
        this.testConnection();
        
        // Auto-check connection every 30 seconds
        setInterval(() => this.testConnection(), 30000);
    },
    
    async testConnection() {
        try {
            const response = await fetch(`${this.endpoint}/_localstack/health`, {
                method: 'GET',
                mode: 'cors'
            });
            
            if (response.ok) {
                const data = await response.json();
                this.isConnected = true;
                this.updateStatus('connected', data);
                console.log('✅ LocalStack connected:', data);
                return true;
            }
        } catch (error) {
            this.isConnected = false;
            this.updateStatus('disconnected');
            console.log('❌ LocalStack not available:', error.message);
            return false;
        }
    },
    
    updateStatus(status, data = null) {
        const statusElement = document.getElementById('localstack-status');
        if (!statusElement) return;
        
        if (status === 'connected') {
            statusElement.textContent = 'LocalStack: Connected';
            statusElement.className = 'px-2 py-1 text-xs bg-green-100 text-green-800 rounded';
            
            // Update services count
            if (data && data.services) {
                const runningServices = Object.values(data.services).filter(s => s === 'running').length;
                const servicesElement = document.getElementById('localstack-services');
                if (servicesElement) {
                    servicesElement.textContent = `${runningServices} services`;
                }
            }
        } else {
            statusElement.textContent = 'LocalStack: Disconnected';
            statusElement.className = 'px-2 py-1 text-xs bg-red-100 text-red-800 rounded';
        }
    },
    
    async deployTerraform(code) {
        if (!this.isConnected) {
            alert('LocalStack is not connected. Please start LocalStack first.');
            return;
        }
        
        console.log('Deploying Terraform to LocalStack...');
        
        // In a real implementation, you would:
        // 1. Send code to backend
        // 2. Backend runs terraform init/apply
        // 3. Return results
        
        // For now, we'll simulate and make direct API calls
        await this.simulateDeployment(code);
    },
    
    async simulateDeployment(code) {
        // Extract resources from code
        const resources = this.extractResourcesFromCode(code);
        
        console.log(`Found ${resources.length} resources to deploy`);
        
        // Deploy each resource
        for (const resource of resources) {
            await this.deployResource(resource);
        }
    },
    
    extractResourcesFromCode(code) {
        const resources = [];
        const resourceRegex = /resource\s+"([^"]+)"\s+"([^"]+)"/g;
        let match;
        
        while ((match = resourceRegex.exec(code)) !== null) {
            const [_, type, name] = match;
            resources.push({ type, name });
        }
        
        return resources;
    },
    
    async deployResource(resource) {
        console.log(`Deploying ${resource.type}: ${resource.name}`);
        
        // Simulate API calls based on resource type
        switch (resource.type) {
            case 'aws_s3_bucket':
                await this.createS3Bucket(resource.name);
                break;
            case 'aws_vpc':
                await this.createVPC(resource.name);
                break;
            case 'aws_instance':
                await this.createEC2Instance(resource.name);
                break;
            default:
                console.log(`Skipping ${resource.type} (not implemented)`);
        }
    },
    
    async createS3Bucket(bucketName) {
        try {
            // Create bucket
            const response = await fetch(`${this.endpoint}/${bucketName}`, {
                method: 'PUT',
                mode: 'cors'
            });
            
            if (response.ok) {
                console.log(`✅ Created S3 bucket: ${bucketName}`);
                return true;
            }
        } catch (error) {
            console.log(`❌ Failed to create S3 bucket: ${error.message}`);
        }
        return false;
    },
    
    async createVPC(vpcName) {
        // For EC2 operations, we'd use AWS SDK or make proper API calls
        console.log(`Would create VPC: ${vpcName}`);
        // In real implementation: awslocal ec2 create-vpc --cidr-block 10.0.0.0/16
        return true;
    },
    
    async createEC2Instance(instanceName) {
        console.log(`Would create EC2 instance: ${instanceName}`);
        return true;
    },
    
    async listResources() {
        try {
            // List S3 buckets
            const response = await fetch(`${this.endpoint}/`, {
                method: 'GET',
                mode: 'cors'
            });
            
            if (response.ok) {
                const text = await response.text();
                console.log('S3 Buckets:', text);
                return text;
            }
        } catch (error) {
            console.log('Failed to list resources:', error);
        }
    },
    
    async clearAllResources() {
        if (!confirm('This will delete all LocalStack resources. Continue?')) {
            return;
        }
        
        console.log('Clearing all LocalStack resources...');
        // In real implementation, you would:
        // 1. List all resources
        // 2. Delete each one
        // 3. Or restart LocalStack container
    }
};