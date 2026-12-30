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
  readonly remove = output<Plant>();
  readonly edit = output<Plant>();

  onDeleteClicked(): void {
    const plant = this.plant();
    if (plant.id !== undefined) {
      this.remove.emit(plant);
    }
  }

  onEditClicked(): void {
    this.edit.emit(this.plant());
  }
}
