// Terraform Parser - Similar to terravision
class TerraformParser {
    constructor() {
        this.resources = [];
        this.connections = [];
    }
    
    parse(code) {
        this.resources = [];
        this.connections = [];
        
        // Extract resource blocks
        const resourceRegex = /resource\s+"([^"]+)"\s+"([^"]+)"\s*{([^}]+(?:{[^}]*}[^}]*)*)}/gs;
        let match;
        
        while ((match = resourceRegex.exec(code)) !== null) {
            const [fullMatch, type, name, body] = match;
            this.parseResource(type, name, body);
        }
        
        // Build connections based on dependencies
        this.buildConnections();
        
        return {
            resources: this.resources,
            connections: this.connections
        };
    }
    
    parseResource(type, name, body) {
        const resource = {
            id: `res_${type}_${name}`,
            type: `aws_${type}`,
            name: name,
            properties: {},
            dependencies: [],
            x: 0,
            y: 0,
            status: 'pending'
        };
        
        // Parse properties
        this.parseProperties(body, resource);
        
        // Set icon based on type
        resource.icon = this.getIconForType(type);
        resource.color = this.getColorForType(type);
        
        this.resources.push(resource);
        return resource;
    }
    
    parseProperties(body, resource) {
        // Match property lines (key = value)
        const propRegex = /(\w+)\s*=\s*([^#\n]+)/g;
        let propMatch;
        
        while ((propMatch = propRegex.exec(body)) !== null) {
            const key = propMatch[1].trim();
            let value = propMatch[2].trim().replace(/,$/, '');
            
            // Remove quotes
            value = value.replace(/^["']|["']$/g, '');
            resource.properties[key] = value;
            
            // Check for dependencies (references to other resources)
            if (value.includes('aws_')) {
                const deps = value.match(/aws_([^\.]+)\.([^\.]+)/g) || [];
                resource.dependencies.push(...deps);
            }
        }
    }
    
    buildConnections() {
        for (const source of this.resources) {
            for (const dep of source.dependencies) {
                const [_, depType, depName] = dep.match(/aws_([^\.]+)\.([^\.]+)/) || [];
                if (depType && depName) {
                    const target = this.resources.find(r => 
                        r.type === `aws_${depType}` && r.name === depName
                    );
                    
                    if (target) {
                        this.connections.push({
                            id: `conn_${source.id}_${target.id}`,
                            source: source.id,
                            target: target.id,
                            type: 'depends_on'
                        });
                    }
                }
            }
        }
    }
    
    getIconForType(type) {
        const icons = {
            'vpc': 'cloud',
            'subnet': 'globe',
            'instance': 'server',
            'security_group': 'shield',
            'db_instance': 'database',
            's3_bucket': 'hard-drive',
            'lambda_function': 'zap',
            'lb': 'git-merge',
            'nat_gateway': 'git-merge',
            'internet_gateway': 'wifi',
            'dynamodb_table': 'table'
        };
        
        return icons[type] || 'box';
    }
    
    getColorForType(type) {
        const colors = {
            'vpc': '#3b82f6',           // blue
            'subnet': '#10b981',         // green
            'instance': '#8b5cf6',       // purple
            'security_group': '#ef4444', // red
            'db_instance': '#0ea5e9',    // sky
            's3_bucket': '#f59e0b',      // yellow
            'lambda_function': '#f97316',// orange
            'lb': '#6366f1',             // indigo
            'default': '#6b7280'         // gray
        };
        
        return colors[type] || colors.default;
    }
    
    // Auto-layout using simple grid
    autoLayout() {
        const cols = 3;
        this.resources.forEach((resource, index) => {
            resource.x = 100 + (index % cols) * 250;
            resource.y = 100 + Math.floor(index / cols) * 180;
        });
    }
}

// Export for browser
if (typeof window !== 'undefined') {
    window.TerraformParser = TerraformParser;
}
