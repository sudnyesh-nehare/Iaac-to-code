// Diagram Renderer - Creates visual graph
class DiagramRenderer {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.nodes = new Map();
        this.edges = [];
    }
    
    render(parserResult) {
        this.clear();
        
        // Create nodes
        parserResult.resources.forEach(resource => {
            this.createNode(resource);
        });
        
        // Create edges
        parserResult.connections.forEach(connection => {
            this.createEdge(connection);
        });
        
        // Update positions
        this.updatePositions();
    }
    
    createNode(resource) {
        const node = document.createElement('div');
        node.id = resource.id;
        node.className = 'resource-node';
        node.style.position = 'absolute';
        node.style.left = `${resource.x}px`;
        node.style.top = `${resource.y}px`;
        node.style.borderColor = resource.color;
        node.style.backgroundColor = `${resource.color}15`; // Add transparency
        
        // Status indicator
        const statusClass = `status-${resource.status}`;
        
        node.innerHTML = `
            <div class="node-header" style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1px solid #e5e5e5;">
                <i data-lucide="${resource.icon}" style="color: ${resource.color}; width: 16px; height: 16px;"></i>
                <div class="node-title" style="font-weight: bold; font-size: 10px; text-transform: uppercase; flex-grow: 1;">${resource.name}</div>
                <div class="node-status ${statusClass}" style="font-size: 8px; padding: 2px 4px; border-radius: 3px; background: ${resource.status === 'deployed' ? '#10b981' : resource.status === 'failed' ? '#ef4444' : '#f59e0b'}; color: white;">${resource.status}</div>
            </div>
            <div class="node-props" style="font-size: 9px; color: #4b5563;">
                <div style="margin-bottom: 2px;"><strong>Type:</strong> ${resource.type.replace('aws_', '')}</div>
                ${this.formatProperties(resource.properties)}
            </div>
        `;
        
        // Make draggable
        this.makeDraggable(node, resource);
        
        this.container.appendChild(node);
        this.nodes.set(resource.id, { element: node, resource: resource });
    }
    
    formatProperties(props) {
        let html = '';
        const importantProps = ['instance_type', 'engine', 'bucket', 'cidr_block', 'availability_zone'];
        
        importantProps.forEach(prop => {
            if (props[prop]) {
                const value = props[prop];
                const displayValue = value.length > 20 ? value.substring(0, 17) + '...' : value;
                html += `<div style="display: flex; justify-content: space-between; margin-bottom: 1px;">
                    <span style="color: #374151;">${prop}:</span>
                    <span style="color: #059669; font-family: monospace;">${displayValue}</span>
                </div>`;
            }
        });
        
        return html || '<div style="color: #9ca3af;">No properties shown</div>';
    }
    
    createEdge(connection) {
        // We'll use SVG for edges
        const svg = this.getOrCreateSVG();
        
        const sourceNode = this.nodes.get(connection.source)?.element;
        const targetNode = this.nodes.get(connection.target)?.element;
        
        if (!sourceNode || !targetNode) return;
        
        const sourceRect = sourceNode.getBoundingClientRect();
        const targetRect = targetNode.getBoundingClientRect();
        const containerRect = this.container.getBoundingClientRect();
        
        const x1 = sourceRect.left + sourceRect.width / 2 - containerRect.left;
        const y1 = sourceRect.top + sourceRect.height / 2 - containerRect.top;
        const x2 = targetRect.left + targetRect.width / 2 - containerRect.left;
        const y2 = targetRect.top + targetRect.height / 2 - containerRect.top;
        
        // Create SVG line
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1);
        line.setAttribute('y1', y1);
        line.setAttribute('x2', x2);
        line.setAttribute('y2', y2);
        line.setAttribute('stroke', '#000');
        line.setAttribute('stroke-width', '2');
        line.setAttribute('marker-end', 'url(#arrowhead)');
        line.setAttribute('class', 'edge-line');
        
        // Add hover effect
        line.addEventListener('mouseenter', () => {
            line.setAttribute('stroke', '#ef4444');
            line.setAttribute('stroke-width', '3');
        });
        
        line.addEventListener('mouseleave', () => {
            line.setAttribute('stroke', '#000');
            line.setAttribute('stroke-width', '2');
        });
        
        svg.appendChild(line);
        this.edges.push({ element: line, connection: connection });
    }
    
    getOrCreateSVG() {
        let svg = this.container.querySelector('svg');
        if (!svg) {
            svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.style.position = 'absolute';
            svg.style.top = '0';
            svg.style.left = '0';
            svg.style.width = '100%';
            svg.style.height = '100%';
            svg.style.pointerEvents = 'none';
            
            // Add arrowhead marker definition
            const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
            marker.setAttribute('id', 'arrowhead');
            marker.setAttribute('markerWidth', '10');
            marker.setAttribute('markerHeight', '7');
            marker.setAttribute('refX', '9');
            marker.setAttribute('refY', '3.5');
            marker.setAttribute('orient', 'auto');
            
            const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
            polygon.setAttribute('points', '0 0, 10 3.5, 0 7');
            polygon.setAttribute('fill', '#000');
            
            marker.appendChild(polygon);
            defs.appendChild(marker);
            svg.appendChild(defs);
            
            this.container.appendChild(svg);
        }
        
        return svg;
    }
    
    makeDraggable(element, resource) {
        element.addEventListener('mousedown', (e) => {
            e.preventDefault();
            
            let startX = e.clientX;
            let startY = e.clientY;
            let origX = resource.x;
            let origY = resource.y;
            
            const onMouseMove = (moveEvent) => {
                const dx = moveEvent.clientX - startX;
                const dy = moveEvent.clientY - startY;
                resource.x = origX + dx;
                resource.y = origY + dy;
                element.style.left = `${resource.x}px`;
                element.style.top = `${resource.y}px`;
                this.updateEdges();
            };
            
            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            };
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }
    
    updateEdges() {
        // Clear existing edges
        const svg = this.container.querySelector('svg');
        if (svg) {
            const lines = svg.querySelectorAll('line');
            lines.forEach(line => line.remove());
        }
        
        // Recreate edges
        this.edges.forEach(edge => {
            this.createEdge(edge.connection);
        });
    }
    
    updatePositions() {
        this.nodes.forEach((nodeData, id) => {
            const node = nodeData.element;
            const resource = nodeData.resource;
            node.style.left = `${resource.x}px`;
            node.style.top = `${resource.y}px`;
        });
        this.updateEdges();
    }
    
    clear() {
        this.container.innerHTML = '';
        this.nodes.clear();
        this.edges = [];
    }
    
    // Update resource status (for deployment feedback)
    updateResourceStatus(resourceId, status) {
        const nodeData = this.nodes.get(resourceId);
        if (nodeData) {
            nodeData.resource.status = status;
            const statusElement = nodeData.element.querySelector('.node-status');
            if (statusElement) {
                statusElement.textContent = status;
                statusElement.style.background = status === 'deployed' ? '#10b981' : 
                                               status === 'failed' ? '#ef4444' : 
                                               status === 'deploying' ? '#3b82f6' : '#f59e0b';
            }
        }
    }
}

// Export for browser
if (typeof window !== 'undefined') {
    window.DiagramRenderer = DiagramRenderer;
}
