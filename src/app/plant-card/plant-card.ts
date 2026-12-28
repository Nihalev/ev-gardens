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
  readonly remove = output<number>();
  readonly edit = output<Plant>();

  onDeleteClicked(): void {
    const id = this.plant().id;
    if (id !== undefined) {
      this.remove.emit(id);
    }
  }

  onEditClicked(): void {
    this.edit.emit(this.plant());
  }
}
