import './index.css';

interface AppData {
  id: string;
  name: string;
  url: string;
  icon: string;
  category: string;
  description: string;
  paid: boolean;
  price?: number;
}

class AppStore {
  private apps: AppData[] = [];
  private currentCategory: string = 'All';
  private searchQuery: string = '';
  private isModalOpen: boolean = false;
  private currentView: 'Home' | 'Settings' = 'Home';

  constructor() {
    this.init();
  }

  private async init() {
    await this.loadApps();
    this.render();
  }

  private async loadApps() {
    const saved = localStorage.getItem('my_app_store_apps');
    if (saved) {
      this.apps = JSON.parse(saved);
    } else {
      try {
        const response = await fetch('/apps.json');
        this.apps = await response.json();
        this.saveToStorage();
      } catch (e) {
        console.error('Failed to load initial apps', e);
        this.apps = [];
      }
    }
  }

  private saveToStorage() {
    localStorage.setItem('my_app_store_apps', JSON.stringify(this.apps));
  }

  private resetData() {
    if (confirm('Are you sure you want to reset all data? This will restore the default apps.')) {
      localStorage.removeItem('my_app_store_apps');
      this.init();
    }
  }

  private exportData() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.apps, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "my_app_store_backup.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  }

  private render() {
    const root = document.getElementById('app');
    if (!root) return;

    // Save current search input state if we are on Home view
    let selectionStart: number | null = null;
    let selectionEnd: number | null = null;
    if (this.currentView === 'Home') {
      const searchInput = document.getElementById('search-input') as HTMLInputElement;
      selectionStart = searchInput?.selectionStart;
      selectionEnd = searchInput?.selectionEnd;
    }

    const filteredApps = this.apps.filter(app => {
      const matchesCategory = this.currentCategory === 'All' || app.category === this.currentCategory;
      const matchesSearch = app.name.toLowerCase().includes(this.searchQuery.toLowerCase()) || 
                           app.description.toLowerCase().includes(this.searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    const categories = ['All', ...new Set(this.apps.map(app => app.category))];

    const homeContent = `
      <main class="mt-20 px-6 max-w-4xl mx-auto">
        <!-- Search Bar -->
        <section class="mb-8">
          <div class="relative">
            <span class="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-ink/40">search</span>
            <input 
              type="text" 
              id="search-input"
              placeholder="Search for apps..." 
              value="${this.searchQuery}"
              class="w-full h-14 pl-12 pr-4 bg-surface-low border-none rounded-2xl text-ink placeholder:text-ink/40 focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </section>

        <!-- Categories -->
        <section class="mb-10 overflow-x-auto hide-scrollbar -mx-6 px-6">
          <div class="flex items-center gap-3 whitespace-nowrap">
            ${categories.map(cat => `
              <button 
                class="category-btn px-6 py-2.5 rounded-full font-medium transition-all ${this.currentCategory === cat ? 'bg-primary text-white shadow-md' : 'bg-surface text-ink/70 hover:bg-surface-high'}"
                data-category="${cat}"
              >
                ${cat}
              </button>
            `).join('')}
          </div>
        </section>

        <!-- App Grid -->
        <section class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          ${filteredApps.length > 0 ? filteredApps.map(app => `
            <div class="bg-white p-5 rounded-2xl shadow-sm border border-surface-high flex flex-col gap-4 group hover:shadow-md transition-all">
              <div class="flex gap-4">
                <div class="w-16 h-16 rounded-2xl bg-surface-low flex items-center justify-center text-3xl shrink-0 shadow-inner">
                  ${app.icon}
                </div>
                <div class="flex-1 min-w-0">
                  <div class="flex justify-between items-start mb-1">
                    <h3 class="font-headline font-bold text-lg text-ink truncate">${app.name}</h3>
                    <span class="px-2 py-0.5 bg-surface-high text-[10px] font-bold uppercase tracking-wider text-ink/60 rounded-md">${app.category}</span>
                  </div>
                  <p class="text-ink/60 text-sm line-clamp-2 leading-relaxed">${app.description}</p>
                </div>
              </div>
              <div class="flex gap-2 pt-2">
                <button 
                  class="launch-btn flex-1 py-3 bg-gradient-to-br from-primary to-accent text-white rounded-full font-semibold shadow-md active:scale-95 transition-all"
                  data-url="${app.url}"
                >
                  ${app.paid ? `Buy $${app.price}` : 'Launch'}
                </button>
                <button 
                  class="delete-btn p-3 text-ink/20 hover:text-red-500 transition-colors"
                  data-id="${app.id}"
                >
                  <span class="material-symbols-outlined">delete</span>
                </button>
              </div>
            </div>
          `).join('') : `
            <div class="col-span-full py-20 text-center">
              <span class="material-symbols-outlined text-6xl text-ink/10 mb-4">search_off</span>
              <p class="text-ink/40">No apps found matching your criteria.</p>
            </div>
          `}
        </section>
      </main>
    `;

    const settingsContent = `
      <main class="mt-20 px-6 max-w-2xl mx-auto">
        <h2 class="font-headline font-extrabold text-3xl text-ink mb-8">Settings</h2>
        
        <div class="space-y-6">
          <div class="bg-white p-6 rounded-3xl shadow-sm border border-surface-high">
            <h3 class="font-bold text-lg mb-4">Data Management</h3>
            <div class="space-y-4">
              <button id="export-btn" class="w-full flex items-center justify-between p-4 bg-surface-low rounded-2xl hover:bg-surface-high transition-colors active:scale-[0.98]">
                <div class="flex items-center gap-4">
                  <span class="material-symbols-outlined text-primary">download</span>
                  <span class="font-semibold">Export Backup (JSON)</span>
                </div>
                <span class="material-symbols-outlined text-ink/20">chevron_right</span>
              </button>
              
              <button id="reset-btn" class="w-full flex items-center justify-between p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-colors active:scale-[0.98]">
                <div class="flex items-center gap-4">
                  <span class="material-symbols-outlined">delete_forever</span>
                  <span class="font-semibold">Reset to Defaults</span>
                </div>
                <span class="material-symbols-outlined text-red-200">chevron_right</span>
              </button>
            </div>
          </div>

          <div class="bg-white p-6 rounded-3xl shadow-sm border border-surface-high">
            <h3 class="font-bold text-lg mb-4">About</h3>
            <div class="space-y-2 text-sm text-ink/60">
              <p>My App Store v1.0.0</p>
              <p>A personal dashboard for your favorite web tools.</p>
              <p>© 2026 Digital Living Room</p>
            </div>
          </div>
        </div>
      </main>
    `;

    root.innerHTML = `
      <div class="min-h-screen pb-24">
        <!-- Header -->
        <header class="fixed top-0 w-full z-50 bg-bg/80 backdrop-blur-md shadow-sm">
          <div class="flex justify-between items-center px-6 h-16 max-w-4xl mx-auto">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-primary">storefront</span>
              <h1 class="font-headline font-extrabold italic text-primary text-2xl tracking-tight">My App Store</h1>
            </div>
          </div>
        </header>

        ${this.currentView === 'Home' ? homeContent : settingsContent}

        <!-- Bottom Navigation -->
        <nav class="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-4 pt-2 bg-bg/80 backdrop-blur-md rounded-t-3xl z-50 border-t border-surface-high shadow-lg">
          <button id="nav-home" class="flex flex-col items-center justify-center p-2 active:scale-90 transition-transform ${this.currentView === 'Home' ? 'text-primary' : 'text-ink/40'}">
            <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' ${this.currentView === 'Home' ? 1 : 0};">home</span>
            <span class="text-[10px] font-bold uppercase tracking-widest mt-1">Home</span>
          </button>
          <button id="add-btn" class="flex flex-col items-center justify-center bg-gradient-to-br from-primary to-accent text-white rounded-full p-4 -mt-8 shadow-xl active:scale-90 transition-transform">
            <span class="material-symbols-outlined">add</span>
          </button>
          <button id="nav-settings" class="flex flex-col items-center justify-center p-2 active:scale-90 transition-transform ${this.currentView === 'Settings' ? 'text-primary' : 'text-ink/40'}">
            <span class="material-symbols-outlined" style="font-variation-settings: 'FILL' ${this.currentView === 'Settings' ? 1 : 0};">settings</span>
            <span class="text-[10px] font-bold uppercase tracking-widest mt-1">Settings</span>
          </button>
        </nav>

        <!-- Add App Modal -->
        <div id="modal" class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-ink/20 backdrop-blur-sm transition-opacity ${this.isModalOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}">
          <div class="bg-bg w-full max-w-lg rounded-[2rem] shadow-2xl overflow-hidden border border-surface-high transform transition-transform ${this.isModalOpen ? 'scale-100' : 'scale-95'}">
            <div class="px-8 pt-8 pb-4 flex justify-between items-start">
              <div>
                <h2 class="font-headline font-extrabold text-3xl text-ink tracking-tight">Add New App</h2>
                <p class="text-ink/60 mt-1">Populate your digital living room.</p>
              </div>
              <button id="close-modal" class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-high transition-colors text-ink/40">
                <span class="material-symbols-outlined">close</span>
              </button>
            </div>
            <form id="add-app-form" class="px-8 py-4 space-y-6">
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5">
                  <label class="block text-[10px] font-bold text-ink/40 uppercase tracking-widest px-1">App Name</label>
                  <input type="text" name="name" required placeholder="e.g. Dream Journal" class="w-full bg-surface-low border-none rounded-xl px-4 py-3 text-ink placeholder:text-ink/20 focus:ring-2 focus:ring-primary/20 shadow-sm transition-all outline-none">
                </div>
                <div class="space-y-1.5">
                  <label class="block text-[10px] font-bold text-ink/40 uppercase tracking-widest px-1">Category</label>
                  <input type="text" name="category" required placeholder="e.g. Productivity" class="w-full bg-surface-low border-none rounded-xl px-4 py-3 text-ink placeholder:text-ink/20 focus:ring-2 focus:ring-primary/20 shadow-sm transition-all outline-none">
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-1.5">
                  <label class="block text-[10px] font-bold text-ink/40 uppercase tracking-widest px-1">App URL</label>
                  <input type="url" name="url" required placeholder="https://..." class="w-full bg-surface-low border-none rounded-xl px-4 py-3 text-ink placeholder:text-ink/20 focus:ring-2 focus:ring-primary/20 shadow-sm transition-all outline-none">
                </div>
                <div class="space-y-1.5">
                  <label class="block text-[10px] font-bold text-ink/40 uppercase tracking-widest px-1">Icon (Emoji)</label>
                  <input type="text" name="icon" required placeholder="🚀" class="w-full bg-surface-low border-none rounded-xl px-4 py-3 text-ink placeholder:text-ink/20 focus:ring-2 focus:ring-primary/20 shadow-sm transition-all outline-none">
                </div>
              </div>
              <div class="space-y-1.5">
                <label class="block text-[10px] font-bold text-ink/40 uppercase tracking-widest px-1">Description</label>
                <textarea name="description" required rows="3" placeholder="Tell us what this app does..." class="w-full bg-surface-low border-none rounded-2xl px-4 py-3 text-ink placeholder:text-ink/20 focus:ring-2 focus:ring-primary/20 shadow-sm transition-all outline-none resize-none"></textarea>
              </div>
              <div class="flex items-center gap-4">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" name="paid" id="paid-checkbox" class="rounded text-primary focus:ring-primary/20">
                  <span class="text-sm font-medium text-ink/60">Paid App</span>
                </label>
                <input type="number" name="price" id="price-input" step="0.01" placeholder="Price" class="w-24 bg-surface-low border-none rounded-xl px-4 py-2 text-ink placeholder:text-ink/20 focus:ring-2 focus:ring-primary/20 shadow-sm transition-all outline-none hidden">
              </div>
              <div class="pt-4 flex flex-col sm:flex-row-reverse gap-3 pb-8">
                <button type="submit" class="flex-1 bg-gradient-to-br from-primary to-accent text-white font-bold py-4 px-8 rounded-full shadow-lg active:scale-95 transition-all flex items-center justify-center gap-2">
                  <span class="material-symbols-outlined">check_circle</span>
                  Save App
                </button>
                <button type="button" id="cancel-modal" class="flex-1 bg-surface-high text-ink font-semibold py-4 px-8 rounded-full active:scale-95 transition-all">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();

    // Restore search input focus and selection
    if (this.currentView === 'Home') {
      const newSearchInput = document.getElementById('search-input') as HTMLInputElement;
      if (newSearchInput && selectionStart !== null && selectionEnd !== null) {
        newSearchInput.focus();
        newSearchInput.setSelectionRange(selectionStart, selectionEnd);
      }
    }
  }

  private attachEventListeners() {
    // View Switching
    document.getElementById('nav-home')?.addEventListener('click', () => {
      this.currentView = 'Home';
      this.render();
    });

    document.getElementById('nav-settings')?.addEventListener('click', () => {
      this.currentView = 'Settings';
      this.render();
    });

    if (this.currentView === 'Home') {
      // Search
      const searchInput = document.getElementById('search-input') as HTMLInputElement;
      searchInput?.addEventListener('input', (e) => {
        this.searchQuery = (e.target as HTMLInputElement).value;
        this.render();
      });

      // Categories
      document.querySelectorAll('.category-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          this.currentCategory = (btn as HTMLElement).dataset.category || 'All';
          this.render();
        });
      });

      // Launch
      document.querySelectorAll('.launch-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const url = (btn as HTMLElement).dataset.url;
          if (url) window.open(url, '_blank');
        });
      });

      // Delete
      document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLElement).dataset.id;
          this.apps = this.apps.filter(app => app.id !== id);
          this.saveToStorage();
          this.render();
        });
      });
    } else {
      // Settings Actions
      document.getElementById('export-btn')?.addEventListener('click', () => this.exportData());
      document.getElementById('reset-btn')?.addEventListener('click', () => this.resetData());
    }

    // Modal
    document.getElementById('add-btn')?.addEventListener('click', () => {
      this.isModalOpen = true;
      this.render();
    });

    document.getElementById('close-modal')?.addEventListener('click', () => {
      this.isModalOpen = false;
      this.render();
    });

    document.getElementById('cancel-modal')?.addEventListener('click', () => {
      this.isModalOpen = false;
      this.render();
    });

    // Form
    const form = document.getElementById('add-app-form') as HTMLFormElement;
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const newApp: AppData = {
        id: Date.now().toString(),
        name: formData.get('name') as string,
        category: formData.get('category') as string,
        url: formData.get('url') as string,
        icon: formData.get('icon') as string,
        description: formData.get('description') as string,
        paid: formData.get('paid') === 'on',
        price: formData.get('price') ? parseFloat(formData.get('price') as string) : undefined
      };
      this.apps.push(newApp);
      this.saveToStorage();
      this.isModalOpen = false;
      this.currentView = 'Home'; // Switch back to home to see the new app
      this.render();
    });

    // Paid checkbox toggle
    const paidCheckbox = document.getElementById('paid-checkbox') as HTMLInputElement;
    const priceInput = document.getElementById('price-input') as HTMLInputElement;
    paidCheckbox?.addEventListener('change', () => {
      if (paidCheckbox.checked) {
        priceInput?.classList.remove('hidden');
        priceInput?.setAttribute('required', 'true');
      } else {
        priceInput?.classList.add('hidden');
        priceInput?.removeAttribute('required');
      }
    });
  }
}

new AppStore();
