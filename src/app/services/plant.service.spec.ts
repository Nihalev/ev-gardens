import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Plant } from '../models/plant.model';
import { PlantService } from './plant.service';

describe('PlantService', () => {
  let service: PlantService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PlantService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch plants', () => {
    const mockPlants: Plant[] = [
      { id: 1, product_name: 'Monstera', product_image: 'data:image/png;base64,abc' },
    ];

    let result: Plant[] | undefined;
    service.getPlants().subscribe((plants) => (result = plants));

    const req = httpMock.expectOne(environment.apiUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockPlants);

    expect(result).toEqual(mockPlants);
  });

  it('should fetch plants from an API envelope', () => {
    const mockPlants: Plant[] = [
      { id: 4, product_name: 'Pothos', product_image: 'data:image/png;base64,pothos' },
    ];

    let result: Plant[] | undefined;
    service.getPlants().subscribe((plants) => (result = plants));

    const req = httpMock.expectOne(environment.apiUrl);
    req.flush({ status: 'success', data: mockPlants });

    expect(result).toEqual(mockPlants);
  });

  it('should add a plant and unwrap Django envelope response', () => {
    const payload = { product_name: 'Fern', product_image: 'data:image/png;base64,xyz' };
    const created: Plant = { id: 2, ...payload };

    let result: Plant | undefined;
    service.addPlant(payload).subscribe((plant) => (result = plant));

    const req = httpMock.expectOne(environment.apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({ status: 'success', data: created });

    expect(result).toEqual(created);
  });

  it('should add a plant when API returns a bare plant object', () => {
    const payload = { product_name: 'Iris', product_image: 'data:image/png;base64,iris' };
    const created: Plant = { id: 3, ...payload };

    let result: Plant | undefined;
    service.addPlant(payload).subscribe((plant) => (result = plant));

    const req = httpMock.expectOne(environment.apiUrl);
    req.flush(created);

    expect(result).toEqual(created);
  });

  it('should update a plant via PATCH and unwrap envelope response', () => {
    const updated: Plant = {
      id: 7,
      product_name: 'Updated Fern',
      product_image: 'data:image/png;base64,xyz',
    };

    let result: Plant | undefined;
    service.updatePlant(7, { product_name: 'Updated Fern' }).subscribe((plant) => (result = plant));

    const req = httpMock.expectOne(`${environment.apiUrl}7/`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ product_name: 'Updated Fern' });
    req.flush({ status: 'success', data: updated });

    expect(result).toEqual(updated);
  });

  it('should delete a plant by id', () => {
    let completed = false;
    service.deletePlant(42).subscribe({
      complete: () => (completed = true),
    });

    const req = httpMock.expectOne(`${environment.apiUrl}42/`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    expect(completed).toBe(true);
  });
});
