import { TestBed } from '@angular/core/testing';
import { Plant } from '../models/plant.model';
import { PlantCard } from './plant-card';

describe('PlantCard', () => {
  const samplePlant: Plant = {
    id: 7,
    product_name: 'aloe vera',
    product_image: 'data:image/png;base64,abc',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PlantCard],
    }).compileComponents();
  });

  it('should render titlecased plant name and image', async () => {
    const fixture = TestBed.createComponent(PlantCard);
    fixture.componentRef.setInput('plant', samplePlant);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.name')?.textContent?.trim()).toBe('Aloe Vera');
    expect(el.querySelector('img')?.getAttribute('src')).toBe(samplePlant.product_image);
  });

  it('should emit edit and remove events with the plant', () => {
    const fixture = TestBed.createComponent(PlantCard);
    fixture.componentRef.setInput('plant', samplePlant);
    const component = fixture.componentInstance;

    const removedPlants: Plant[] = [];
    const editedPlants: Plant[] = [];
    component.remove.subscribe((plant) => removedPlants.push(plant));
    component.edit.subscribe((plant) => editedPlants.push(plant));

    component.onEditClicked();
    component.onDeleteClicked();

    expect(editedPlants).toEqual([samplePlant]);
    expect(removedPlants).toEqual([samplePlant]);
  });

  it('should not emit remove when plant id is undefined', () => {
    const fixture = TestBed.createComponent(PlantCard);
    fixture.componentRef.setInput('plant', { product_name: 'Cactus', product_image: null });

    const removedPlants: Plant[] = [];
    fixture.componentInstance.remove.subscribe((plant) => removedPlants.push(plant));
    fixture.componentInstance.onDeleteClicked();

    expect(removedPlants).toEqual([]);
  });
});
