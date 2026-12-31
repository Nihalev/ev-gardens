import {
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CurrencyPipe, DatePipe, KeyValuePipe, PercentPipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Header, type HeaderPage } from './header/header';
import { Plant } from './models/plant.model';
import { PlantCard } from './plant-card/plant-card';
import { firstValueFrom } from 'rxjs';
import { AuditLog, CareStats, CheckoutRequest, CheckoutSession, ClimateData, ContactInquiry, HealthIssue, HealthEntry, IdentificationSuggestion, PlantService, StoreOrder } from './services/plant.service';
import { AuthService } from './services/auth.service';
import { compressImageFile } from './utils/image-compression';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const TOAST_DURATION_MS = 3500;

export type SortOption = 'newest' | 'oldest' | 'name-asc' | 'name-desc' | 'price-asc' | 'price-desc' | 'discount-desc';
export type CategoryFilter = 'all' | string;

interface CartLine {
  plantId: number;
  quantity: number;
}

export interface ToastMessage {
  message: string;
  kind: 'success' | 'danger';
}

interface OfflineConflict {
  mutationId: string;
  plantId?: number;
  plantName: string;
  method: OfflineMutation['method'];
  localPayload?: OfflineMutation['payload'];
  serverPlant?: Plant;
  message: string;
}

interface OfflineMutation {
  id: string;
  method: 'create' | 'update' | 'delete';
  plantId?: number;
  payload?: Omit<Plant, 'id'> | Partial<Omit<Plant, 'id'>>;
  basedOn?: string;
  createdAt: string;
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, Header, PlantCard, DatePipe, KeyValuePipe, CurrencyPipe, PercentPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly plantService = inject(PlantService);
  protected readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly plantNameInput = viewChild<ElementRef<HTMLInputElement>>('plantNameInput');

  private toastTimerId: ReturnType<typeof setTimeout> | null = null;
  private previouslyFocusedElement: HTMLElement | null = null;

  protected readonly title = signal('Verdant Market');
  protected readonly plants = signal<Plant[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly sortBy = signal<SortOption>('newest');
  protected readonly categoryFilter = signal<CategoryFilter>('all');
  protected readonly favoritesOnly = signal(false);
  protected readonly darkMode = signal(false);
  protected readonly favoriteIds = signal<Set<number>>(new Set());
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly deleting = signal(false);
  protected readonly processingImage = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly toast = signal<ToastMessage | null>(null);

  protected readonly modalOpen = signal(false);
  protected readonly editingPlant = signal<Plant | null>(null);
  protected readonly plantPendingDelete = signal<Plant | null>(null);
  protected readonly selectedPlant = signal<Plant | null>(null);
  protected readonly selectedImageDataUrl = signal<string | null>(null);
  private readonly selectedImageFile = signal<File | null>(null);
  protected readonly compressedImageKb = signal<number | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly loginOpen = signal(false);
  protected readonly authMode = signal<'sign-in' | 'sign-up'>('sign-in');
  protected readonly authBusy = signal(false);
  protected readonly authError = signal<string | null>(null);
  protected readonly authMessage = signal<string | null>(null);
  protected readonly adminPanelOpen = signal(false);
  protected readonly csvBusy = signal(false);
  protected readonly auditLogs = signal<AuditLog[]>([]);
  protected readonly auditLoading = signal(false);
  protected readonly inventoryFilter = signal('all');
  protected readonly availabilityFilter = signal<'all' | 'in-stock' | 'out-of-stock'>('all');
  protected readonly priceMin = signal<number | null>(null);
  protected readonly priceMax = signal<number | null>(null);
  protected readonly collectionFilter = signal('all');
  protected readonly careStats = signal<CareStats | null>(null);
  protected readonly healthEntries = signal<HealthEntry[]>([]);
  protected readonly healthNote = signal('');
  protected readonly healthLoading = signal(false);
  private readonly healthPhotoFile = signal<File | null>(null);
  protected readonly healthPhotoBusy = signal(false);
  protected readonly pendingSyncCount = signal(0);
  protected readonly syncConflicts = signal<OfflineConflict[]>([]);
  protected readonly notificationsEnabled = signal(false);
  protected readonly offline = signal(false);
  protected readonly locale = signal<'en' | 'fr' | 'es'>(
    (typeof window !== 'undefined' ? localStorage.getItem('ev-gardens-language') : null) as 'en' | 'fr' | 'es' || 'en',
  );
  protected readonly identificationSuggestions = signal<IdentificationSuggestion[]>([]);
  protected readonly identifying = signal(false);
  protected readonly teamInviteEmail = signal('');
  protected readonly teamInviteRole = signal<'viewer' | 'editor'>('viewer');
  protected readonly cartOpen = signal(false);
  protected readonly activePage = signal<HeaderPage>(this.pageFromHash());
  protected readonly checkoutOpen = signal(false);
  protected readonly checkoutBusy = signal(false);
  protected readonly checkoutError = signal<string | null>(null);
  protected readonly contactBusy = signal(false);
  protected readonly contactSent = signal(false);
  protected readonly orders = signal<StoreOrder[]>([]);
  protected readonly contactInquiries = signal<ContactInquiry[]>([]);
  protected readonly cart = signal<CartLine[]>([]);
  protected readonly detailQuantity = signal(1);
  protected readonly pincode = signal('');
  protected readonly pincodeMessage = signal<string | null>(null);
  protected readonly recentlyViewedIds = signal<number[]>([]);
  protected readonly cartCount = computed(() => this.cart().reduce((sum, line) => sum + line.quantity, 0));
  protected readonly cartTotal = computed(() => this.cart().reduce((sum, line) => {
    const plant = this.plants().find((item) => item.id === line.plantId);
    return sum + (plant?.retail_price || 0) * line.quantity;
  }, 0));
  protected readonly cartSavings = computed(() => this.cart().reduce((sum, line) => {
    const plant = this.plants().find((item) => item.id === line.plantId);
    const comparePrice = plant?.compare_at_price || plant?.retail_price || 0;
    return sum + Math.max(0, comparePrice - (plant?.retail_price || 0)) * line.quantity;
  }, 0));
  protected readonly recentlyViewedPlants = computed(() =>
    this.recentlyViewedIds()
      .map((id) => this.plants().find((plant) => plant.id === id))
      .filter((plant): plant is Plant => plant !== undefined),
  );
  protected readonly climate = signal<ClimateData | null>(null);
  protected readonly healthIssues = signal<HealthIssue[]>([]);
  protected readonly healthIssueLoading = signal(false);

  protected readonly plantForm = this.fb.group({
    product_name: ['', [Validators.required]],
    category: ['Other', [Validators.required]],
    light_requirement: [''],
    watering_frequency: [''],
    description: [''],
    next_watering_date: [''],
    last_watered_date: [''],
    next_fertilizing_date: [''],
    tags: [''],
    inventory_status: ['owned'],
    health_notes: [''],
    collection: [''],
    purchase_price: [''],
    retail_price: [''],
    compare_at_price: [''],
    is_bestseller: [false],
    stock_quantity: ['0'],
    purchase_date: [''],
    location: [''],
    supplier_url: [''],
    wishlist_url: [''],
    scientific_name: [''],
  });

  protected readonly authForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected readonly checkoutForm = this.fb.group({
    customer_name: ['', Validators.required],
    customer_email: ['', [Validators.required, Validators.email]],
    customer_phone: ['', Validators.required],
    line1: ['', Validators.required],
    line2: [''],
    city: ['', Validators.required],
    state: ['', Validators.required],
    postal_code: ['', Validators.required],
    country: ['India', Validators.required],
  });

  protected readonly contactForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    subject: ['', Validators.required],
    message: ['', [Validators.required, Validators.maxLength(5000)]],
  });

  protected readonly categoryOptions = [
    'Indoor tropical',
    'Succulent',
    'Flowering',
    'Herb',
    'Outdoor',
    'Other',
  ];

  protected readonly availableCategories = computed(() => [
    'all',
    ...new Set(this.plants().map((plant) => plant.category || 'Other')),
  ]);
  protected readonly availableCollections = computed(() => [
    'all',
    ...new Set(this.plants().map((plant) => plant.collection || 'Unsorted')),
  ]);
  protected readonly categoryTiles = computed(() =>
    this.availableCategories()
      .slice(1)
      .map((category) => {
        const matching = this.plants().filter((plant) => (plant.category || 'Other') === category);
        return {
          category,
          count: matching.length,
          image: matching.find((plant) => plant.product_image)?.product_image ?? null,
        };
      }),
  );
  protected readonly overduePlants = computed(() => {
    const today = new Date().toISOString().slice(0, 10);
    return this.plants().filter((plant) =>
      (plant.next_watering_date && plant.next_watering_date < today) ||
      (plant.next_fertilizing_date && plant.next_fertilizing_date < today),
    );
  });

  protected readonly inventoryValue = computed(() =>
    this.plants().reduce((total, plant) => total + (plant.purchase_price || 0), 0),
  );

  protected readonly heroImage = computed(() =>
    this.plants().find((plant) => plant.product_name.toLowerCase().includes('monstera'))?.product_image ||
    this.plants()[0]?.product_image ||
    null,
  );

  protected readonly filteredPlants = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const list = this.plants();
    const filtered = query
      ? list.filter((plant) => plant.product_name.toLowerCase().includes(query))
      : [...list];
    const tagged = query
      ? filtered.filter((plant) =>
          (plant.tags || []).some((tag) => tag.toLowerCase().includes(query)) ||
          plant.product_name.toLowerCase().includes(query) ||
          (plant.scientific_name || '').toLowerCase().includes(query) ||
          (plant.light_requirement || '').toLowerCase().includes(query) ||
          (plant.watering_frequency || '').toLowerCase().includes(query) ||
          (plant.location || '').toLowerCase().includes(query) ||
          (plant.collection || '').toLowerCase().includes(query) ||
          (plant.health_notes || '').toLowerCase().includes(query)
        )
      : filtered;
    const category = this.categoryFilter();
    const categoryFiltered =
      category === 'all'
        ? tagged
        : tagged.filter((plant) => (plant.category || 'Other') === category);
    const inventory = this.inventoryFilter() === 'all'
      ? categoryFiltered
      : categoryFiltered.filter((plant) => (plant.inventory_status || 'owned') === this.inventoryFilter());
    const availability = this.availabilityFilter() === 'all'
      ? inventory
      : inventory.filter((plant) => this.availabilityFilter() === 'in-stock'
          ? (plant.stock_quantity || 0) > 0
          : (plant.stock_quantity || 0) <= 0);
    const minPrice = this.priceMin();
    const maxPrice = this.priceMax();
    const priceFiltered = availability.filter((plant) => {
      const price = plant.retail_price ?? 0;
      return (minPrice === null || price >= minPrice) && (maxPrice === null || price <= maxPrice);
    });
    const collection = this.collectionFilter() === 'all'
      ? priceFiltered
      : priceFiltered.filter((plant) => (plant.collection || 'Unsorted') === this.collectionFilter());
    const favoritesFiltered = this.favoritesOnly()
      ? collection.filter((plant) => plant.id !== undefined && this.isFavorite(plant.id))
      : collection;

    switch (this.sortBy()) {
      case 'oldest':
        return favoritesFiltered.reverse();
      case 'name-asc':
        return favoritesFiltered.sort((a, b) => a.product_name.localeCompare(b.product_name));
      case 'name-desc':
        return favoritesFiltered.sort((a, b) => b.product_name.localeCompare(a.product_name));
      case 'price-asc':
        return favoritesFiltered.sort((a, b) => (a.retail_price || 0) - (b.retail_price || 0));
      case 'price-desc':
        return favoritesFiltered.sort((a, b) => (b.retail_price || 0) - (a.retail_price || 0));
      case 'discount-desc':
        return favoritesFiltered.sort((a, b) => {
          const discount = (plant: Plant) => {
            const retail = plant.retail_price || 0;
            const compare = plant.compare_at_price || retail;
            return retail > 0 && compare > retail ? (compare - retail) / compare : 0;
          };
          return discount(b) - discount(a);
        });
      case 'newest':
      default:
        return favoritesFiltered;
    }
  });

  protected readonly featuredPlants = computed(() => this.filteredPlants().slice(0, 3));

  protected readonly isEditing = computed(() => this.editingPlant() !== null);

  protected readonly previewImageUrl = computed(
    () => this.selectedImageDataUrl() ?? this.editingPlant()?.product_image ?? null,
  );

  constructor() {
    effect(() => {
      if (this.modalOpen()) {
        queueMicrotask(() => this.plantNameInput()?.nativeElement.focus());
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.toastTimerId !== null) {
        clearTimeout(this.toastTimerId);
      }
    });
  }

  ngOnInit(): void {
    this.loadPreferences();
    this.loadPlants();
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      void this.syncOfflineMutations();
    }
    if (typeof window !== 'undefined') {
      this.offline.set(!navigator.onLine);
      this.refreshPendingSyncCount();
      if (this.activePage() === 'admin') {
        this.loadAdminData();
      }
      window.addEventListener('hashchange', () => this.syncPageFromHash());
      window.addEventListener('online', () => {
        this.offline.set(false);
        this.loadPlants();
        void this.syncOfflineMutations();
      });
      window.addEventListener('offline', () => this.offline.set(true));
    }
  }

  showPage(page: HeaderPage): void {
    if (page === 'admin' && !this.authService.canManage()) {
      if (!this.authService.isAuthenticated()) {
        this.openLogin();
      } else {
        this.showToast('Administrator access is required.', 'danger');
      }
      return;
    }

    this.activePage.set(page);
    if (page === 'admin') {
      this.loadAdminData();
    }
    if (typeof window !== 'undefined') {
      const route = `#/${page}`;
      if (window.location.hash !== route) {
        window.history.pushState(null, '', route);
      }
      window.scrollTo(0, 0);
    }
  }

  showWishlist(): void {
    this.favoritesOnly.set(true);
    this.showPage('shop');
  }

  shopCategory(category: string): void {
    this.favoritesOnly.set(false);
    this.onCategoryChange(category);
    this.showPage('shop');
  }

  checkPincode(): void {
    const pin = this.pincode().trim();
    this.pincodeMessage.set(
      /^[1-9][0-9]{5}$/.test(pin)
        ? `PIN ${pin} noted. Delivery slots will be confirmed once checkout is activated.`
        : 'Enter a valid 6-digit Indian PIN code.',
    );
  }

  private pageFromHash(): HeaderPage {
    if (typeof window === 'undefined') {
      return 'home';
    }
    const hash = window.location.hash;
    if (hash === '#/shop' || hash === '#catalog') return 'shop';
    if (hash === '#/bag') return 'bag';
    if (hash === '#/contact' || hash === '#contact') return 'contact';
    if (hash === '#/admin') return 'admin';
    return 'home';
  }

  private syncPageFromHash(): void {
    const page = this.pageFromHash();
    this.activePage.set(page);
    if (page === 'admin') {
      this.loadAdminData();
    }
  }

  private loadAdminData(): void {
    this.adminPanelOpen.set(true);
    this.loadAuditLogs();
    this.loadOrders();
    this.loadContactInquiries();
    this.plantService.getStats().subscribe({ next: (stats) => this.careStats.set(stats) });
  }

  navigatorGeolocation(): void {
    if (!navigator.geolocation) {
      this.showToast('Geolocation is not supported by this browser.', 'danger');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => this.loadClimate(position.coords.latitude, position.coords.longitude),
      () => this.showToast('Location permission was denied.', 'danger'),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  loadClimate(latitude: number, longitude: number): void {
    this.plantService.getClimate(latitude, longitude).subscribe({
      next: (data) => this.climate.set(data),
      error: () => this.showToast('Could not load climate recommendations.', 'danger'),
    });
  }

  loadHealthIssues(plantId: number | undefined): void {
    if (plantId === undefined) return;
    this.healthIssueLoading.set(true);
    this.plantService.getHealthIssues(plantId).subscribe({
      next: (issues) => {
        this.healthIssues.set(issues);
        this.healthIssueLoading.set(false);
      },
      error: () => this.healthIssueLoading.set(false),
    });
  }

  setAndAddHealthIssue(plantId: number | undefined, kind: string, name: string, severity: string, treatment: string): void {
    if (plantId === undefined) return;
    this.addHealthIssue(
      plantId,
      kind === 'disease' ? 'disease' : 'pest',
      name,
      severity === 'high' ? 'high' : severity === 'medium' ? 'medium' : 'low',
      treatment,
    );
  }

  addHealthIssue(plantId: number, kind: 'disease' | 'pest', name: string, severity: 'low' | 'medium' | 'high', treatment: string): void {
    if (!name.trim()) return;
    this.plantService.addHealthIssue(plantId, {
      kind,
      name: name.trim(),
      severity,
      treatment: treatment.trim(),
      resolved: false,
    }).subscribe({
      next: (issue) => {
        this.healthIssues.update((issues) => [issue, ...issues]);
        this.showToast('Health issue recorded.', 'success');
      },
      error: () => this.showToast('Could not record the health issue.', 'danger'),
    });
  }

  createWebhook(name: string, url: string): void {
    this.plantService.createWebhook(name, url, ['plant.created', 'plant.updated', 'plant.deleted', 'health.issue']).subscribe({
      next: (webhook) => this.showToast(`Webhook created. Secret: ${webhook.secret}`, 'success'),
      error: () => this.showToast('Could not create the webhook.', 'danger'),
    });
  }

  marketplaceSearch(plant: Plant, provider: 'google' | 'ebay' | 'etsy' = 'google'): void {
    if (typeof window === 'undefined') return;
    window.open(this.plantService.marketplaceSearchUrl(plant.scientific_name || plant.product_name, provider), '_blank', 'noopener,noreferrer');
  }

  setLocale(locale: string): void {
    if (locale !== 'en' && locale !== 'fr' && locale !== 'es') return;
    this.locale.set(locale);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('ev-gardens-language', locale);
    }
  }

  sharePlant(plant: Plant): void {
    if (!plant.id) return;
    this.plantService.sharePlant(plant.id).subscribe({
      next: ({ token }) => {
        const url = `${window.location.origin}/share/${token}`;
        void navigator.clipboard?.writeText(url);
        this.showToast('Public share link copied.', 'success');
      },
      error: () => this.showToast('Could not create a share link.', 'danger'),
    });
  }

  qrUrl(plant: Plant): string {
    if (!plant.public_share_token) return '';
    const url = `${window.location.origin}/share/${plant.public_share_token}`;
    return `https://quickchart.io/qr?text=${encodeURIComponent(url)}&size=240`;
  }

  identifyPlant(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    this.identifying.set(true);
    this.plantService.identifyPlant(file).subscribe({
      next: (suggestions) => {
        this.identificationSuggestions.set(suggestions);
        this.identifying.set(false);
      },
      error: () => {
        this.identifying.set(false);
        this.showToast('PlantNet identification is unavailable. Check the API key.', 'danger');
      },
    });
  }

  applyIdentification(suggestion: IdentificationSuggestion): void {
    this.plantForm.controls.scientific_name.setValue(suggestion.scientific_name);
    this.identificationSuggestions.set([]);
  }

  setTeamInviteRole(role: string): void {
    this.teamInviteRole.set(role === 'editor' ? 'editor' : 'viewer');
  }

  inviteTeamMember(): void {
    const email = this.teamInviteEmail().trim();
    if (!email) return;
    this.plantService.inviteTeamMember(email, this.teamInviteRole()).subscribe({
      next: (invite) => {
        void navigator.clipboard?.writeText(invite.invite_url);
        this.teamInviteEmail.set('');
        this.showToast('Team invite link copied.', 'success');
      },
      error: () => this.showToast('Could not create the team invite.', 'danger'),
    });
  }

  enableCareNotifications(): void {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') {
      this.notificationsEnabled.set(true);
      return;
    }
    Notification.requestPermission().then((permission) => {
      this.notificationsEnabled.set(permission === 'granted');
      if (permission === 'granted') this.notifyDueCare();
    });
  }

  private queueKey = 'ev-gardens-offline-mutations';

  private getOfflineMutations(): OfflineMutation[] {
    if (typeof window === 'undefined') return [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(this.queueKey) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveOfflineMutations(mutations: OfflineMutation[]): void {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(this.queueKey, JSON.stringify(mutations));
    this.refreshPendingSyncCount();
  }

  private refreshPendingSyncCount(): void {
    this.pendingSyncCount.set(this.getOfflineMutations().length);
  }

  private queueOfflineMutation(mutation: Omit<OfflineMutation, 'id' | 'createdAt'>): void {
    const mutations = this.getOfflineMutations();
    mutations.push({
      ...mutation,
      id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
      createdAt: new Date().toISOString(),
    });
    this.saveOfflineMutations(mutations);
  }

  private async syncOfflineMutations(): Promise<void> {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const mutations = this.getOfflineMutations();
    if (mutations.length === 0) return;

    const remaining: OfflineMutation[] = [];
    const conflicts: OfflineConflict[] = [];

    for (const mutation of mutations) {
      try {
        if (mutation.method === 'create') {
          await firstValueFrom(this.plantService.addPlant(mutation.payload as Omit<Plant, 'id'>));
        } else if (mutation.method === 'delete' && mutation.plantId !== undefined) {
          await firstValueFrom(this.plantService.deletePlant(mutation.plantId));
        } else if (mutation.method === 'update' && mutation.plantId !== undefined) {
          if (mutation.basedOn) {
            const current = await firstValueFrom(this.plantService.getPlants());
            const serverPlant = current.find((plant) => plant.id === mutation.plantId);
            if (!serverPlant) {
              conflicts.push({
                mutationId: mutation.id,
                plantId: mutation.plantId,
                plantName: `Plant ${mutation.plantId}`,
                method: mutation.method,
                localPayload: mutation.payload,
                message: 'This plant was deleted on the server.',
              });
              remaining.push(mutation);
              continue;
            }
            const serverSnapshot = JSON.stringify(serverPlant);
            if (mutation.basedOn !== serverSnapshot) {
              conflicts.push({
                mutationId: mutation.id,
                plantId: mutation.plantId,
                plantName: serverPlant.product_name,
                method: mutation.method,
                localPayload: mutation.payload,
                serverPlant,
                message: 'The server copy changed after this edit was queued.',
              });
              remaining.push(mutation);
              continue;
            }
          }
          await firstValueFrom(this.plantService.updatePlant(mutation.plantId, mutation.payload as Partial<Omit<Plant, 'id'>>));
        }
      } catch {
        remaining.push(mutation);
      }
    }

    this.saveOfflineMutations(remaining);
    this.syncConflicts.set(conflicts);
    if (remaining.length === 0 && conflicts.length === 0) {
      this.showToast('Offline changes synced.', 'success');
      this.loadPlants();
    } else if (remaining.length > 0) {
      this.showToast(`${remaining.length} change(s) remain queued.`, 'danger');
    }
  }

  keepServerConflict(conflict: OfflineConflict): void {
    const mutations = this.getOfflineMutations().filter((mutation) => mutation.id !== conflict.mutationId);
    this.saveOfflineMutations(mutations);
    this.syncConflicts.update((conflicts) => conflicts.filter((item) => item.mutationId !== conflict.mutationId));
    this.loadPlants();
    this.showToast('Kept the server version.', 'success');
  }

  keepLocalConflict(conflict: OfflineConflict): void {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.showToast('Reconnect before applying the local version.', 'danger');
      return;
    }

    const mutations = this.getOfflineMutations().filter((mutation) => mutation.id !== conflict.mutationId);
    this.saveOfflineMutations(mutations);

    if (conflict.method === 'update' && conflict.plantId !== undefined && conflict.localPayload) {
      this.plantService.updatePlant(conflict.plantId, conflict.localPayload as Partial<Omit<Plant, 'id'>>).subscribe({
        next: () => {
          this.syncConflicts.update((conflicts) => conflicts.filter((item) => item.mutationId !== conflict.mutationId));
          this.loadPlants();
          this.showToast('Applied the local version.', 'success');
        },
        error: () => this.showToast('Could not apply the local version.', 'danger'),
      });
    } else if (conflict.method === 'delete' && conflict.plantId !== undefined) {
      this.plantService.deletePlant(conflict.plantId).subscribe({
        next: () => {
          this.syncConflicts.update((conflicts) => conflicts.filter((item) => item.mutationId !== conflict.mutationId));
          this.loadPlants();
          this.showToast('Applied the local deletion.', 'success');
        },
        error: () => this.showToast('Could not apply the local deletion.', 'danger'),
      });
    } else {
      this.syncConflicts.update((conflicts) => conflicts.filter((item) => item.mutationId !== conflict.mutationId));
    }
  }

  private notifyDueCare(): void {
    const today = new Date().toISOString().slice(0, 10);
    const due = this.plants().filter((plant) => plant.next_watering_date === today || plant.next_fertilizing_date === today);
    if (due.length > 0 && Notification.permission === 'granted') {
      new Notification('Verdant Market care reminder', { body: `${due.length} plant(s) need care today.` });
    }
  }

  private loadPreferences(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const savedCart = JSON.parse(window.localStorage.getItem('verdant-market-cart') || '[]');
    this.cart.set(Array.isArray(savedCart) ? savedCart : []);
    const savedRecentlyViewed = JSON.parse(window.localStorage.getItem('verdant-market-recently-viewed') || '[]');
    this.recentlyViewedIds.set(
      Array.isArray(savedRecentlyViewed)
        ? savedRecentlyViewed.filter((id): id is number => typeof id === 'number').slice(0, 6)
        : [],
    );
    const savedFavorites = JSON.parse(window.localStorage.getItem('ev-gardens-favorites') || '[]');
    this.favoriteIds.set(new Set(Array.isArray(savedFavorites) ? savedFavorites : []));
    const isDark = window.localStorage.getItem('ev-gardens-dark-mode') === 'true';
    this.darkMode.set(isDark);
    document.body.classList.toggle('dark-mode', isDark);
  }

  loadPlants(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.plantService.getPlants().subscribe({
      next: (res) => {
        // Store newest-first by default so sorting by 'oldest' reverses cleanly.
        this.plants.set([...res].reverse());
        window.localStorage.setItem('ev-gardens-offline-plants', JSON.stringify(res));
        this.loading.set(false);
        this.notifyDueCare();
      },
      error: () => {
        const cached = typeof window !== 'undefined'
          ? window.localStorage.getItem('ev-gardens-offline-plants')
          : null;
        if (cached && typeof navigator !== 'undefined' && navigator.onLine === false) {
          try {
            this.plants.set([...JSON.parse(cached)].reverse());
            this.offline.set(true);
            this.errorMessage.set(null);
            this.loading.set(false);
            return;
          } catch {
            // Fall through to the standard error message.
          }
        }
        this.errorMessage.set('Failed to load plants. Please try again.');
        this.loading.set(false);
      },
    });
  }

  onSearch(query: string): void {
    this.searchQuery.set(query);
  }

  onSortChange(value: string): void {
    const allowed: SortOption[] = ['newest', 'oldest', 'name-asc', 'name-desc', 'price-asc', 'price-desc', 'discount-desc'];
    if (allowed.includes(value as SortOption)) {
      this.sortBy.set(value as SortOption);
    }
  }

  onCategoryChange(value: string): void {
    this.categoryFilter.set(value || 'all');
  }

  onInventoryChange(value: string): void {
    this.inventoryFilter.set(value || 'all');
  }

  onAvailabilityChange(value: string): void {
    this.availabilityFilter.set(value === 'in-stock' || value === 'out-of-stock' ? value : 'all');
  }

  onPriceMinChange(value: string): void {
    const parsed = Number(value);
    this.priceMin.set(value && Number.isFinite(parsed) ? parsed : null);
  }

  onPriceMaxChange(value: string): void {
    const parsed = Number(value);
    this.priceMax.set(value && Number.isFinite(parsed) ? parsed : null);
  }

  resetCatalogFilters(): void {
    this.categoryFilter.set('all');
    this.collectionFilter.set('all');
    this.inventoryFilter.set('all');
    this.availabilityFilter.set('all');
    this.priceMin.set(null);
    this.priceMax.set(null);
    this.favoritesOnly.set(false);
  }

  onCollectionChange(value: string): void {
    this.collectionFilter.set(value || 'all');
  }

  requestHealthEntry(plant: Plant): void {
    if (!plant.id || !this.requireManager()) return;
    this.selectedPlant.set(plant);
    this.healthNote.set('');
    this.healthLoading.set(true);
    this.plantService.getHealthEntries(plant.id).subscribe({
      next: (entries) => { this.healthEntries.set(entries); this.healthLoading.set(false); },
      error: () => { this.healthEntries.set([]); this.healthLoading.set(false); },
    });
  }

  addHealthEntry(): void {
    const plant = this.selectedPlant();
    const note = this.healthNote().trim();
    if (!plant?.id || !note) return;
    this.healthPhotoBusy.set(true);
    const upload = this.healthPhotoFile()
      ? this.authService.uploadPlantImage(this.healthPhotoFile()!)
      : Promise.resolve('');
    upload.then((photoUrl) => {
      this.plantService.addHealthEntry(plant.id!, note, photoUrl).subscribe({
        next: (entry) => {
          this.healthEntries.update((entries) => [entry, ...entries]);
          this.healthNote.set('');
          this.healthPhotoFile.set(null);
          this.healthPhotoBusy.set(false);
          this.showToast('Health note saved.', 'success');
        },
        error: () => {
          this.healthPhotoBusy.set(false);
          this.showToast('Could not save the health note.', 'danger');
        },
      });
    }).catch(() => {
      this.healthPhotoBusy.set(false);
      this.showToast('Could not upload the progress photo.', 'danger');
    });
  }

  onHealthPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.healthPhotoFile.set(input.files?.[0] ?? null);
  }

  toggleFavoritesOnly(): void {
    this.favoritesOnly.update((value) => !value);
  }

  isFavorite(id: number): boolean {
    return this.favoriteIds().has(id);
  }

  toggleFavorite(plant: Plant): void {
    if (plant.id === undefined) {
      return;
    }
    const next = new Set(this.favoriteIds());
    if (next.has(plant.id)) {
      next.delete(plant.id);
    } else {
      next.add(plant.id);
    }
    this.favoriteIds.set(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('ev-gardens-favorites', JSON.stringify([...next]));
    }
  }

  toggleCart(): void {
    this.showPage(this.activePage() === 'bag' ? 'shop' : 'bag');
  }

  cartPlant(plantId: number): Plant | undefined {
    return this.plants().find((plant) => plant.id === plantId);
  }

  addToCart(plant: Plant, quantity = 1): void {
    if (plant.id === undefined || !plant.retail_price || plant.retail_price <= 0) {
      this.showToast('This plant is not currently priced for sale.', 'danger');
      return;
    }
    const qty = Math.max(1, Math.floor(quantity) || 1);
    const existingQuantity = this.cart().find((line) => line.plantId === plant.id)?.quantity || 0;
    if (existingQuantity + qty > (plant.stock_quantity || 0)) {
      this.showToast(`Only ${plant.stock_quantity || 0} in stock for this plant.`, 'danger');
      return;
    }
    this.cart.update((lines) => {
      const existing = lines.find((line) => line.plantId === plant.id);
      return existing
        ? lines.map((line) => line.plantId === plant.id ? { ...line, quantity: line.quantity + qty } : line)
        : [...lines, { plantId: plant.id!, quantity: qty }];
    });
    this.persistCart();
    this.cartOpen.set(true);
    this.checkoutOpen.set(false);
    this.showPage('bag');
    queueMicrotask(() => document.getElementById('shoppingBagPanel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    this.showToast(qty > 1 ? `${qty} × ${plant.product_name} added to your bag.` : `${plant.product_name} added to your bag.`, 'success');
  }

  changeCartQuantity(plantId: number, delta: number): void {
    const line = this.cart().find((item) => item.plantId === plantId);
    const plant = this.cartPlant(plantId);
    if (delta > 0 && line && plant && line.quantity >= (plant.stock_quantity || 0)) {
      this.showToast('No more stock is available for this plant.', 'danger');
      return;
    }
    this.cart.update((lines) => lines
      .map((item) => item.plantId === plantId ? { ...item, quantity: item.quantity + delta } : item)
      .filter((item) => item.quantity > 0));
    this.persistCart();
  }

  removeFromCart(plantId: number): void {
    this.cart.update((lines) => lines.filter((line) => line.plantId !== plantId));
    this.persistCart();
  }

  private persistCart(): void {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('verdant-market-cart', JSON.stringify(this.cart()));
    }
  }

  checkoutUnavailable(): void {
    this.activePage.set('bag');
    this.checkoutOpen.set(true);
    this.checkoutError.set(null);
  }

  submitCheckout(): void {
    if (this.checkoutForm.invalid || this.cart().length === 0) {
      this.checkoutForm.markAllAsTouched();
      return;
    }
    const form = this.checkoutForm.getRawValue();
    const payload: CheckoutRequest = {
      customer_name: form.customer_name.trim(),
      customer_email: form.customer_email.trim(),
      customer_phone: form.customer_phone.trim(),
      address: {
        line1: form.line1.trim(),
        line2: form.line2.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        postal_code: form.postal_code.trim(),
        country: form.country.trim(),
      },
      items: this.cart().map((line) => ({ plant_id: line.plantId, quantity: line.quantity })),
    };
    this.checkoutBusy.set(true);
    this.checkoutError.set(null);
    this.plantService.createCheckout(payload).subscribe({
      next: (session) => {
        this.checkoutBusy.set(false);
        this.launchRazorpayCheckout(session);
      },
      error: (error) => {
        this.checkoutBusy.set(false);
        this.checkoutError.set(error.status === 503
          ? 'Secure UPI checkout is not activated yet. Your bag is saved; please contact the shop to order.'
          : error.error?.data || 'Could not start checkout. Please review your cart and try again.');
      },
    });
  }

  private launchRazorpayCheckout(session: CheckoutSession): void {
    const openCheckout = () => {
      const RazorpayConstructor = (window as unknown as { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } }).Razorpay;
      if (!RazorpayConstructor) {
        this.checkoutError.set('Payment window could not load. Please try again.');
        return;
      }
      const checkout = new RazorpayConstructor({
        key: session.key_id,
        amount: session.amount,
        currency: session.currency,
        name: 'Verdant Market',
        description: 'Plant order',
        order_id: session.gateway_order_id,
        prefill: session.customer,
        theme: { color: '#315d42' },
        handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          this.plantService.verifyCheckout(response).subscribe({
            next: () => {
              this.cart.set([]);
              this.persistCart();
              this.checkoutOpen.set(false);
              this.loadPlants();
              this.showToast(`Order #${session.order_id} paid successfully.`, 'success');
            },
            error: () => this.checkoutError.set('Payment was submitted, but confirmation is pending. Contact support with order #' + session.order_id + '.'),
          });
        },
      });
      checkout.open();
    };

    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      openCheckout();
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = openCheckout;
    script.onerror = () => this.checkoutError.set('Secure checkout could not load. Please try again.');
    document.head.appendChild(script);
  }

  submitContact(): void {
    if (this.contactForm.invalid) {
      this.contactForm.markAllAsTouched();
      return;
    }
    this.contactBusy.set(true);
    this.plantService.sendContactInquiry(this.contactForm.getRawValue()).subscribe({
      next: () => {
        this.contactBusy.set(false);
        this.contactSent.set(true);
        this.contactForm.reset({ name: '', email: '', subject: '', message: '' });
      },
      error: () => this.contactBusy.set(false),
    });
  }

  loadContactInquiries(): void {
    this.plantService.getContactInquiries().subscribe({
      next: (messages) => this.contactInquiries.set(messages),
      error: () => this.showToast('Could not load contact messages.', 'danger'),
    });
  }

  loadOrders(): void {
    this.plantService.getOrders().subscribe({
      next: (orders) => this.orders.set(orders),
      error: () => this.showToast('Could not load orders.', 'danger'),
    });
  }

  toggleDarkMode(): void {
    const next = !this.darkMode();
    this.darkMode.set(next);
    document.body.classList.toggle('dark-mode', next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('ev-gardens-dark-mode', String(next));
    }
  }

  openDetails(plant: Plant): void {
    this.selectedPlant.set(plant);
    this.detailQuantity.set(1);
    this.pincode.set('');
    this.pincodeMessage.set(null);
    if (plant.id !== undefined) {
      this.recentlyViewedIds.update((ids) => [plant.id!, ...ids.filter((id) => id !== plant.id)].slice(0, 6));
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('verdant-market-recently-viewed', JSON.stringify(this.recentlyViewedIds()));
      }
    }
  }

  closeDetails(): void {
    this.selectedPlant.set(null);
  }

  openAddModal(): void {
    if (!this.requireManager()) {
      return;
    }
    this.captureFocus();
    this.resetModalState();
    this.modalOpen.set(true);
  }

  openEditModal(plant: Plant): void {
    if (!this.requireManager()) {
      return;
    }
    this.captureFocus();
    this.resetModalState();
    this.editingPlant.set(plant);
    this.plantForm.controls.product_name.setValue(plant.product_name);
    this.plantForm.controls.category.setValue(plant.category || 'Other');
    this.plantForm.controls.light_requirement.setValue(plant.light_requirement || '');
    this.plantForm.controls.watering_frequency.setValue(plant.watering_frequency || '');
    this.plantForm.controls.description.setValue(plant.description || '');
      this.plantForm.controls.next_watering_date.setValue(plant.next_watering_date || '');
      this.plantForm.controls.last_watered_date.setValue(plant.last_watered_date || '');
      this.plantForm.controls.next_fertilizing_date.setValue(plant.next_fertilizing_date || '');
      this.plantForm.controls.tags.setValue((plant.tags || []).join(', '));
      this.plantForm.controls.inventory_status.setValue(plant.inventory_status || 'owned');
      this.plantForm.controls.health_notes.setValue(plant.health_notes || '');
      this.plantForm.controls.collection.setValue(plant.collection || '');
      this.plantForm.controls.purchase_price.setValue(plant.purchase_price?.toString() || '');
      this.plantForm.controls.retail_price.setValue(plant.retail_price?.toString() || '');
      this.plantForm.controls.compare_at_price.setValue(plant.compare_at_price?.toString() || '');
      this.plantForm.controls.is_bestseller.setValue(plant.is_bestseller || false);
      this.plantForm.controls.stock_quantity.setValue((plant.stock_quantity ?? 0).toString());
      this.plantForm.controls.purchase_date.setValue(plant.purchase_date || '');
      this.plantForm.controls.location.setValue(plant.location || '');
      this.plantForm.controls.supplier_url.setValue(plant.supplier_url || '');
      this.plantForm.controls.wishlist_url.setValue(plant.wishlist_url || '');
      this.plantForm.controls.scientific_name.setValue(plant.scientific_name || '');
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) {
      return;
    }
    this.modalOpen.set(false);
    this.resetModalState();
    this.restoreFocus();
  }

  onModalBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  requestDelete(plant: Plant): void {
    if (!this.requireManager()) {
      return;
    }
    if (plant.id === undefined) {
      return;
    }
    this.plantPendingDelete.set(plant);
  }

  cancelDelete(): void {
    if (this.deleting()) {
      return;
    }
    this.plantPendingDelete.set(null);
  }

  openLogin(): void {
    this.authError.set(null);
    this.authMessage.set(null);
    this.authForm.reset({ email: '', password: '' });
    this.loginOpen.set(true);
  }

  closeLogin(): void {
    if (!this.authBusy()) {
      this.loginOpen.set(false);
    }
  }

  toggleAuthMode(): void {
    this.authMode.update((mode) => (mode === 'sign-in' ? 'sign-up' : 'sign-in'));
    this.authError.set(null);
    this.authMessage.set(null);
  }

  async submitAuth(): Promise<void> {
    if (this.authForm.invalid) {
      this.authForm.markAllAsTouched();
      return;
    }

    this.authBusy.set(true);
    this.authError.set(null);
    this.authMessage.set(null);
    const { email, password } = this.authForm.getRawValue();
    const result =
      this.authMode() === 'sign-in'
        ? await this.authService.signIn(email, password)
        : await this.authService.signUp(email, password);
    this.authBusy.set(false);

    if (result.error) {
      this.authError.set(result.error.message);
      return;
    }

    if (this.authMode() === 'sign-up' && !result.data.session) {
      this.authMessage.set('Account created. Check your email to confirm it, then sign in.');
      return;
    }

    this.loginOpen.set(false);
    this.showToast('Signed in successfully.', 'success');
  }

  async signOut(): Promise<void> {
    await this.authService.signOut();
    if (this.activePage() === 'admin') {
      this.showPage('home');
    }
    this.showToast('Signed out.', 'success');
  }

  toggleAdminPanel(): void {
    this.showPage(this.activePage() === 'admin' ? 'shop' : 'admin');
  }

  loadAuditLogs(): void {
    this.auditLoading.set(true);
    this.plantService.getAuditLogs().subscribe({
      next: (logs) => {
        this.auditLogs.set(logs);
        this.auditLoading.set(false);
      },
      error: () => {
        this.auditLoading.set(false);
        this.showToast('Could not load audit logs.', 'danger');
      },
    });
  }

  exportCsv(): void {
    const headers = [
      'product_name',
      'category',
      'light_requirement',
      'watering_frequency',
      'description',
      'next_watering_date',
      'last_watered_date',
      'next_fertilizing_date',
      'tags',
      'inventory_status',
      'health_notes',
      'collection',
      'retail_price',
      'compare_at_price',
      'is_bestseller',
      'stock_quantity',
      'product_image',
    ];
    const rows = this.plants().map((plant) =>
      headers
        .map((header) => {
          const value = plant[header as keyof Plant];
          return this.csvEscape(Array.isArray(value) ? value.join('|') : String(value ?? ''));
        })
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ev-gardens-plants.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async importCsv(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.csvBusy.set(true);
    try {
      const rows = this.parseCsv(await file.text());
      const imported: Plant[] = [];
      for (const row of rows) {
        const name = row['product_name']?.trim();
        if (!name) continue;
        const changes: Omit<Plant, 'id'> = {
          product_name: name,
          product_image: row['product_image']?.trim() || '',
          category: row['category']?.trim() || 'Other',
          light_requirement: row['light_requirement']?.trim() || '',
          watering_frequency: row['watering_frequency']?.trim() || '',
          description: row['description']?.trim() || '',
          next_watering_date: row['next_watering_date']?.trim() || null,
          last_watered_date: row['last_watered_date']?.trim() || null,
          next_fertilizing_date: row['next_fertilizing_date']?.trim() || null,
          tags: (row['tags'] || '').split('|').map((tag) => tag.trim()).filter(Boolean),
          inventory_status: (row['inventory_status']?.trim() || 'owned') as Plant['inventory_status'],
      health_notes: row['health_notes']?.trim() || '',
          collection: row['collection']?.trim() || '',
          retail_price: row['retail_price']?.trim() ? Number(row['retail_price']) : null,
          compare_at_price: row['compare_at_price']?.trim() ? Number(row['compare_at_price']) : null,
          is_bestseller: ['true', '1', 'yes'].includes((row['is_bestseller'] || '').trim().toLowerCase()),
          stock_quantity: Number(row['stock_quantity']) || 0,
        };
        const existingId = Number(row['id']);
        const saved = existingId
          ? await this.plantService.updatePlant(existingId, changes).toPromise()
          : await this.plantService.addPlant(changes).toPromise();
        if (saved) imported.push(saved);
      }
      this.plants.update((list) => [...imported, ...list]);
      this.showToast(`Imported ${imported.length} plant(s).`, 'success');
    } catch {
      this.showToast('CSV import failed. Check the file and try again.', 'danger');
    } finally {
      this.csvBusy.set(false);
    }
  }

  onDeleteBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.cancelDelete();
    }
  }

  confirmDelete(): void {
    const target = this.plantPendingDelete();
    if (!target || target.id === undefined) {
      return;
    }

    const id = target.id;
    this.deleting.set(true);
    this.errorMessage.set(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.queueOfflineMutation({ method: 'delete', plantId: id });
      this.plants.update((list) => list.filter((plant) => plant.id !== id));
      this.deleting.set(false);
      this.plantPendingDelete.set(null);
      this.showToast(`Queued deletion for "${target.product_name}".`, 'success');
      return;
    }

    this.plantService.deletePlant(id).subscribe({
      next: () => {
        this.plants.update((list) => list.filter((plant) => plant.id !== id));
        this.deleting.set(false);
        this.plantPendingDelete.set(null);
        this.showToast(`Deleted "${target.product_name}".`, 'success');
      },
      error: () => {
        this.deleting.set(false);
        this.plantPendingDelete.set(null);
        this.showToast('Failed to delete plant. Please try again.', 'danger');
      },
    });
  }

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.formError.set(null);
    this.compressedImageKb.set(null);

    if (!file) {
      this.selectedImageDataUrl.set(null);
      this.selectedImageFile.set(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.formError.set('Please select a valid image file.');
      this.selectedImageDataUrl.set(null);
      this.selectedImageFile.set(null);
      input.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      this.formError.set('Image must be 5 MB or smaller.');
      this.selectedImageDataUrl.set(null);
      this.selectedImageFile.set(null);
      input.value = '';
      return;
    }

    this.processingImage.set(true);
    try {
      const result = await compressImageFile(file);
      this.selectedImageDataUrl.set(result.dataUrl);
      this.selectedImageFile.set(file);
      this.compressedImageKb.set(Math.max(1, Math.round(result.byteSize / 1024)));
    } catch {
      this.formError.set('Could not read the selected image file.');
      this.selectedImageDataUrl.set(null);
      this.selectedImageFile.set(null);
    } finally {
      this.processingImage.set(false);
    }
  }

  async savePlant(): Promise<void> {
    if (this.processingImage()) {
      return;
    }

    const trimmedName = this.plantForm.controls.product_name.value.trim();
    if (!trimmedName) {
      this.formError.set('Plant name is required.');
      return;
    }

    const current = this.editingPlant();
    let image = this.selectedImageDataUrl() ?? current?.product_image ?? null;
    if (!image) {
      this.formError.set('Please select a plant image.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);

    const selectedFile = this.selectedImageFile();
    if (selectedFile) {
      try {
        image = await this.authService.uploadPlantImage(selectedFile);
      } catch {
        this.formError.set('Could not upload the image. Please try again.');
        this.saving.set(false);
        return;
      }
    }

    const payload: Omit<Plant, 'id'> = {
      product_name: trimmedName,
      product_image: image,
      category: this.plantForm.controls.category.value,
      light_requirement: this.plantForm.controls.light_requirement.value.trim(),
      watering_frequency: this.plantForm.controls.watering_frequency.value.trim(),
      description: this.plantForm.controls.description.value.trim(),
      next_watering_date: this.plantForm.controls.next_watering_date.value || null,
      last_watered_date: this.plantForm.controls.last_watered_date.value || null,
      next_fertilizing_date: this.plantForm.controls.next_fertilizing_date.value || null,
      tags: this.plantForm.controls.tags.value.split(',').map((tag) => tag.trim()).filter(Boolean),
      inventory_status: this.plantForm.controls.inventory_status.value as Plant['inventory_status'],
      health_notes: this.plantForm.controls.health_notes.value.trim(),
      collection: this.plantForm.controls.collection.value.trim(),
      purchase_price: this.plantForm.controls.purchase_price.value ? Number(this.plantForm.controls.purchase_price.value) : null,
      retail_price: this.plantForm.controls.retail_price.value ? Number(this.plantForm.controls.retail_price.value) : null,
      compare_at_price: this.plantForm.controls.compare_at_price.value ? Number(this.plantForm.controls.compare_at_price.value) : null,
      is_bestseller: this.plantForm.controls.is_bestseller.value,
      stock_quantity: Number(this.plantForm.controls.stock_quantity.value) || 0,
      purchase_date: this.plantForm.controls.purchase_date.value || null,
      location: this.plantForm.controls.location.value.trim(),
      supplier_url: this.plantForm.controls.supplier_url.value.trim(),
      wishlist_url: this.plantForm.controls.wishlist_url.value.trim(),
      scientific_name: this.plantForm.controls.scientific_name.value.trim(),
    };

    if (current?.id !== undefined) {
      const targetId = current.id;
      const newImage = selectedFile ? image : null;
        const changes: Partial<Omit<Plant, 'id'>> = {
          product_name: trimmedName,
          category: this.plantForm.controls.category.value,
          light_requirement: this.plantForm.controls.light_requirement.value.trim(),
          watering_frequency: this.plantForm.controls.watering_frequency.value.trim(),
          description: this.plantForm.controls.description.value.trim(),
           next_watering_date: this.plantForm.controls.next_watering_date.value || null,
           last_watered_date: this.plantForm.controls.last_watered_date.value || null,
           next_fertilizing_date: this.plantForm.controls.next_fertilizing_date.value || null,
           tags: this.plantForm.controls.tags.value.split(',').map((tag) => tag.trim()).filter(Boolean),
           inventory_status: this.plantForm.controls.inventory_status.value as Plant['inventory_status'],
           health_notes: this.plantForm.controls.health_notes.value.trim(),
           collection: this.plantForm.controls.collection.value.trim(),
           purchase_price: this.plantForm.controls.purchase_price.value ? Number(this.plantForm.controls.purchase_price.value) : null,
      retail_price: this.plantForm.controls.retail_price.value ? Number(this.plantForm.controls.retail_price.value) : null,
      compare_at_price: this.plantForm.controls.compare_at_price.value ? Number(this.plantForm.controls.compare_at_price.value) : null,
      is_bestseller: this.plantForm.controls.is_bestseller.value,
      stock_quantity: Number(this.plantForm.controls.stock_quantity.value) || 0,
           purchase_date: this.plantForm.controls.purchase_date.value || null,
           location: this.plantForm.controls.location.value.trim(),
           supplier_url: this.plantForm.controls.supplier_url.value.trim(),
           wishlist_url: this.plantForm.controls.wishlist_url.value.trim(),
           scientific_name: this.plantForm.controls.scientific_name.value.trim(),
          ...(newImage ? { product_image: newImage } : {}),
        };

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        this.queueOfflineMutation({
          method: 'update',
          plantId: targetId,
          payload: changes,
          basedOn: JSON.stringify(current),
        });
        this.plants.update((list) => list.map((plant) =>
          plant.id === targetId ? { ...plant, ...changes } : plant,
        ) as Plant[]);
        this.saving.set(false);
        this.modalOpen.set(false);
        this.resetModalState();
        this.restoreFocus();
        this.showToast(`Queued update for "${trimmedName}".`, 'success');
        return;
      }

      this.plantService.updatePlant(targetId, changes).subscribe({
        next: (updated) => {
          this.plants.update((list) =>
            list.map((plant) => (plant.id === targetId ? updated : plant)),
          );
          this.saving.set(false);
          this.modalOpen.set(false);
          this.resetModalState();
          this.restoreFocus();
          this.showToast(`Updated "${updated.product_name}".`, 'success');
        },
        error: () => {
          this.formError.set('Failed to update plant. Please try again.');
          this.saving.set(false);
        },
      });
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.queueOfflineMutation({ method: 'create', payload });
      const optimistic: Plant = { ...payload, id: -(Date.now()) };
      this.plants.update((list) => [optimistic, ...list]);
      this.saving.set(false);
      this.modalOpen.set(false);
      this.resetModalState();
      this.restoreFocus();
      this.showToast(`Queued creation for "${trimmedName}".`, 'success');
      return;
    }

    this.plantService.addPlant(payload).subscribe({
      next: (created) => {
        this.plants.update((list) => [created, ...list]);
        this.saving.set(false);
        this.modalOpen.set(false);
        this.resetModalState();
        this.restoreFocus();
        this.showToast(`Added "${created.product_name}".`, 'success');
      },
      error: () => {
        this.formError.set('Failed to add plant. Please try again.');
        this.saving.set(false);
      },
    });
  }

  dismissToast(): void {
    if (this.toastTimerId !== null) {
      clearTimeout(this.toastTimerId);
      this.toastTimerId = null;
    }
    this.toast.set(null);
  }

  private showToast(message: string, kind: 'success' | 'danger'): void {
    this.dismissToast();
    this.toast.set({ message, kind });
    this.toastTimerId = setTimeout(() => {
      this.toast.set(null);
      this.toastTimerId = null;
    }, TOAST_DURATION_MS);
  }

  private csvEscape(value: string): string {
    return /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  }

  private parseCsv(text: string): Record<string, string>[] {
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length < 2) return [];
    const parseLine = (line: string): string[] => {
      const values: string[] = [];
      let value = '';
      let quoted = false;
      for (let i = 0; i < line.length; i += 1) {
        const char = line[i];
        if (char === '"' && quoted && line[i + 1] === '"') {
          value += '"';
          i += 1;
        } else if (char === '"') {
          quoted = !quoted;
        } else if (char === ',' && !quoted) {
          values.push(value);
          value = '';
        } else {
          value += char;
        }
      }
      values.push(value);
      return values;
    };
    const headers = parseLine(lines[0]);
    return lines.slice(1).map((line) =>
      Object.fromEntries(parseLine(line).map((value, index) => [headers[index], value])),
    );
  }

  private requireManager(): boolean {
    if (!this.authService.isAuthenticated()) {
      this.openLogin();
      return false;
    }
    if (this.authService.canManage()) {
      return true;
    }
    this.showToast('Administrator access is required to manage plants.', 'danger');
    return false;
  }

  private resetModalState(): void {
    this.editingPlant.set(null);
    this.selectedImageDataUrl.set(null);
    this.selectedImageFile.set(null);
    this.compressedImageKb.set(null);
    this.processingImage.set(false);
    this.formError.set(null);
    this.plantForm.reset({
      product_name: '',
      category: 'Other',
      light_requirement: '',
      watering_frequency: '',
      description: '',
      next_watering_date: '',
      retail_price: '',
      compare_at_price: '',
      is_bestseller: false,
      stock_quantity: '0',
    });
  }

  private captureFocus(): void {
    const activeElement = document.activeElement;
    this.previouslyFocusedElement = activeElement instanceof HTMLElement ? activeElement : null;
  }

  private restoreFocus(): void {
    const element = this.previouslyFocusedElement;
    this.previouslyFocusedElement = null;
    queueMicrotask(() => element?.focus());
  }
}
