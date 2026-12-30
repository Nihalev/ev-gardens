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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Header } from './header/header';
import { Plant } from './models/plant.model';
import { PlantCard } from './plant-card/plant-card';
import { PlantService } from './services/plant.service';
import { AuthService } from './services/auth.service';
import { compressImageFile } from './utils/image-compression';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const TOAST_DURATION_MS = 3500;

export type SortOption = 'newest' | 'oldest' | 'name-asc' | 'name-desc';
export type CategoryFilter = 'all' | string;

export interface ToastMessage {
  message: string;
  kind: 'success' | 'danger';
}

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, Header, PlantCard],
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

  protected readonly title = signal('Ev-gardens');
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

  protected readonly plantForm = this.fb.group({
    product_name: ['', [Validators.required]],
    category: ['Other', [Validators.required]],
    light_requirement: [''],
    watering_frequency: [''],
    description: [''],
    next_watering_date: [''],
  });

  protected readonly authForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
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

  protected readonly filteredPlants = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const list = this.plants();
    const filtered = query
      ? list.filter((plant) => plant.product_name.toLowerCase().includes(query))
      : [...list];
    const category = this.categoryFilter();
    const categoryFiltered =
      category === 'all'
        ? filtered
        : filtered.filter((plant) => (plant.category || 'Other') === category);
    const favoritesFiltered = this.favoritesOnly()
      ? categoryFiltered.filter((plant) => plant.id !== undefined && this.isFavorite(plant.id))
      : categoryFiltered;

    switch (this.sortBy()) {
      case 'oldest':
        return favoritesFiltered.reverse();
      case 'name-asc':
        return favoritesFiltered.sort((a, b) => a.product_name.localeCompare(b.product_name));
      case 'name-desc':
        return favoritesFiltered.sort((a, b) => b.product_name.localeCompare(a.product_name));
      case 'newest':
      default:
        return favoritesFiltered;
    }
  });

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
  }

  private loadPreferences(): void {
    if (typeof window === 'undefined') {
      return;
    }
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
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Failed to load plants. Please try again.');
        this.loading.set(false);
      },
    });
  }

  onSearch(query: string): void {
    this.searchQuery.set(query);
  }

  onSortChange(value: string): void {
    const allowed: SortOption[] = ['newest', 'oldest', 'name-asc', 'name-desc'];
    if (allowed.includes(value as SortOption)) {
      this.sortBy.set(value as SortOption);
    }
  }

  onCategoryChange(value: string): void {
    this.categoryFilter.set(value || 'all');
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
  }

  closeDetails(): void {
    this.selectedPlant.set(null);
  }

  openAddModal(): void {
    if (!this.requireAuthentication()) {
      return;
    }
    this.captureFocus();
    this.resetModalState();
    this.modalOpen.set(true);
  }

  openEditModal(plant: Plant): void {
    if (!this.requireAuthentication()) {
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
    if (!this.requireAuthentication()) {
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
    this.showToast('Signed out.', 'success');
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
          ...(newImage ? { product_image: newImage } : {}),
        };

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

  private requireAuthentication(): boolean {
    if (this.authService.isAuthenticated()) {
      return true;
    }
    this.openLogin();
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
