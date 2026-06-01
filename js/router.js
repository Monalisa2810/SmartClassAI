// js/router.js
export class Router {
    constructor(routes, rootElement) {
        this.routes = routes;
        this.rootElement = rootElement;
        this.currentView = null;
        this.unsubscribeAuth = null;
        
        window.addEventListener('hashchange', () => this.handleRoute());
    }

    async handleRoute() {
        let path = window.location.hash.slice(1) || '/';
        
        // Find matching route
        let route = this.routes.find(r => r.path === path);
        
        // Handle parameterized routes (e.g., /quiz/:id)
        if (!route) {
            for (const r of this.routes) {
                if (r.path.includes(':')) {
                    const routeParts = r.path.split('/');
                    const pathParts = path.split('/');
                    
                    if (routeParts.length === pathParts.length) {
                        let match = true;
                        const params = {};
                        
                        for (let i = 0; i < routeParts.length; i++) {
                            if (routeParts[i].startsWith(':')) {
                                params[routeParts[i].substring(1)] = pathParts[i];
                            } else if (routeParts[i] !== pathParts[i]) {
                                match = false;
                                break;
                            }
                        }
                        
                        if (match) {
                            route = { ...r, params };
                            break;
                        }
                    }
                }
            }
        }
        
        if (!route) {
            route = this.routes.find(r => r.path === '*');
        }

        // Check authentication requirements
        const user = window.appState?.user;
        
        if (route.requiresAuth && !user) {
            window.location.hash = '/login';
            return;
        }

        if (route.guestOnly && user) {
            window.location.hash = user.role === 'teacher' ? '/teacher' : '/student';
            return;
        }

        if (route.roles && user && !route.roles.includes(user.role)) {
            window.location.hash = user.role === 'teacher' ? '/teacher' : '/student';
            return;
        }

        // Cleanup previous view
        if (this.currentView && this.currentView.destroy) {
            this.currentView.destroy();
        }

        // Render layout
        if (route.hideLayout) {
            document.getElementById('sidebar')?.classList.add('hidden');
            document.getElementById('topbar')?.classList.add('hidden');
            document.getElementById('main-wrapper')?.style.setProperty('margin-left', '0');
        } else {
            document.getElementById('sidebar')?.classList.remove('hidden');
            document.getElementById('topbar')?.classList.remove('hidden');
            document.getElementById('main-wrapper')?.style.removeProperty('margin-left');
        }

        // Render view
        try {
            this.currentView = await route.view(route.params);
            
            // Apply enter animation class
            const container = document.createElement('div');
            container.className = 'view-enter';
            container.innerHTML = this.currentView.template;
            
            this.rootElement.innerHTML = '';
            this.rootElement.appendChild(container);
            
            if (this.currentView.init) {
                await this.currentView.init();
            }
        } catch (error) {
            console.error('Error rendering view:', error);
            this.rootElement.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">⚠️</div>
                    <h3>Error loading page</h3>
                    <p>${error.message}</p>
                    <button class="btn btn-primary mt-4" onclick="window.history.back()">Go Back</button>
                </div>
            `;
        }
    }

    navigate(path) {
        window.location.hash = path;
    }
}
