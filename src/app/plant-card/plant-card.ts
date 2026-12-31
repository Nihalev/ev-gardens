import { CurrencyPipe, TitleCasePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Plant } from '../models/plant.model';

@Component({
  selector: 'app-plant-card',
  imports: [TitleCasePipe, CurrencyPipe],
  templateUrl: './plant-card.html',
  styleUrl: './plant-card.css',
})
export class PlantCard {
  readonly plant = input.required<Plant>();
  readonly favorite = input(false);
  readonly canManage = input(false);
  readonly remove = output<Plant>();
  readonly edit = output<Plant>();
  readonly view = output<Plant>();
  readonly toggleFavorite = output<Plant>();
  readonly addToCart = output<Plant>();

  thumbnailUrl(url: string | null | undefined): string | null {
    return url || null;
  }

  hasRetailPrice(): boolean {
    const price = this.plant().retail_price;
    return price !== null && price !== undefined && price > 0;
  }

  discountPercent(): number {
    const retail = this.plant().retail_price || 0;
    const compare = this.plant().compare_at_price || 0;
    return retail > 0 && compare > retail ? Math.round(((compare - retail) / compare) * 100) : 0;
  }

  stockLabel(): string {
    const stock = this.plant().stock_quantity || 0;
    if (stock <= 0) return 'Sold out';
    return stock <= 10 ? `Only ${stock} left` : `${stock} in stock`;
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
