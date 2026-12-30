import { TitleCasePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Plant } from '../models/plant.model';

@Component({
  selector: 'app-plant-card',
  imports: [TitleCasePipe],
  templateUrl: './plant-card.html',
  styleUrl: './plant-card.css',
})
export class PlantCard {
  readonly plant = input.required<Plant>();
  readonly favorite = input(false);
  readonly remove = output<Plant>();
  readonly edit = output<Plant>();
  readonly view = output<Plant>();
  readonly toggleFavorite = output<Plant>();

  thumbnailUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    return url.includes('/storage/v1/object/public/')
      ? url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/') + '?width=640&quality=75'
      : url;
  }

  onDeleteClicked(): void {
    const plant = this.plant();
    if (plant.id !== undefined) {
      this.remove.emit(plant);
    }
  }

  onEditClicked(): void {
    this.edit.emit(this.plant());
  }

  onViewClicked(): void {
    this.view.emit(this.plant());
  }

  onFavoriteClicked(): void {
    this.toggleFavorite.emit(this.plant());
  }
}
