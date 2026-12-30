import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap } from 'rxjs';
import { Header } from './header/header';
import { Plant } from './models/plant.model';
import { PlantCard } from './plant-card/plant-card';
import { PlantService } from './services/plant.service';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule, Header, PlantCard],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly plantService = inject(PlantService);

  protected readonly title = signal('Ev-gardens');
  protected readonly plants = signal<Plant[]>([]);
  protected readonly searchQuery = signal('');
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly modalOpen = signal(false);
  protected readonly editingPlant = signal<Plant | null>(null);
  protected readonly selectedImageDataUrl = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);

  protected readonly plantForm = this.fb.group({
    product_name: ['', [Validators.required]],
  });

  protected readonly filteredPlants = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const list = this.plants();
    if (!query) {
      return list;
    }
    return list.filter((plant) => plant.product_name.toLowerCase().includes(query));
  });

  protected readonly isEditing = computed(() => this.editingPlant() !== null);

  protected readonly previewImageUrl = computed(
    () => this.selectedImageDataUrl() ?? this.editingPlant()?.product_image ?? null,
  );

  ngOnInit(): void {
    this.loadPlants();
  }

  loadPlants(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.plantService.getPlants().subscribe({
      next: (res) => {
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

  openAddModal(): void {
    this.resetModalState();
    this.modalOpen.set(true);
  }

  openEditModal(plant: Plant): void {
    this.resetModalState();
    this.editingPlant.set(plant);
    this.plantForm.controls.product_name.setValue(plant.product_name);
    this.modalOpen.set(true);
  }

  closeModal(): void {
    if (this.saving()) {
      return;
    }
    this.modalOpen.set(false);
    this.resetModalState();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.formError.set(null);

    if (!file) {
      this.selectedImageDataUrl.set(null);
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.formError.set('Please select a valid image file.');
      this.selectedImageDataUrl.set(null);
      input.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      this.formError.set('Image must be 5 MB or smaller.');
      this.selectedImageDataUrl.set(null);
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.selectedImageDataUrl.set(reader.result);
      }
    };
    reader.onerror = () => {
      this.formError.set('Could not read the selected image file.');
      this.selectedImageDataUrl.set(null);
    };
    reader.readAsDataURL(file);
  }

  savePlant(): void {
    const trimmedName = this.plantForm.controls.product_name.value.trim();
    if (!trimmedName) {
      this.formError.set('Plant name is required.');
      return;
    }

    const current = this.editingPlant();
    const image = this.selectedImageDataUrl() ?? current?.product_image ?? null;
    if (!image) {
      this.formError.set('Please select a plant image.');
      return;
    }

    const payload: Omit<Plant, 'id'> = {
      product_name: trimmedName,
      product_image: image,
    };

    this.saving.set(true);
    this.formError.set(null);

    if (current?.id !== undefined) {
      // Create the replacement first so canceling or failing an edit never loses the existing plant.
      // Preserves compatibility with the backend's GET/POST/DELETE endpoints.
      const previousId = current.id;
      this.plantService
        .addPlant(payload)
        .pipe(
          switchMap((created) =>
            this.plantService.deletePlant(previousId).pipe(
              switchMap(() => [created]),
            ),
          ),
        )
        .subscribe({
          next: (created) => {
            this.plants.update((list) => [created, ...list.filter((p) => p.id !== previousId)]);
            this.saving.set(false);
            this.modalOpen.set(false);
            this.resetModalState();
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
      },
      error: () => {
        this.formError.set('Failed to add plant. Please try again.');
        this.saving.set(false);
      },
    });
  }

  removePlant(id: number): void {
    this.errorMessage.set(null);

    this.plantService.deletePlant(id).subscribe({
      next: () => {
        this.plants.update((list) => list.filter((plant) => plant.id !== id));
      },
      error: () => {
        this.errorMessage.set('Failed to delete plant. Please try again.');
      },
    });
  }

  private resetModalState(): void {
    this.editingPlant.set(null);
    this.selectedImageDataUrl.set(null);
    this.formError.set(null);
    this.plantForm.reset({ product_name: '' });
  }
}
