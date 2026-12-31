import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../environments/environment';
import { App } from './app';
import { Plant } from './models/plant.model';
import { AuthService } from './services/auth.service';

describe('App', () => {
  let httpMock: HttpTestingController;

  const samplePlants: Plant[] = [
    { id: 1, product_name: 'Rose', product_image: 'data:image/png;base64,rose' },
    { id: 2, product_name: 'Aloe', product_image: 'data:image/png;base64,aloe' },
    { id: 3, product_name: 'Tulip', product_image: 'data:image/png;base64,tulip' },
  ];

  const getRenderedNames = (fixture: { nativeElement: unknown }): string[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.name')).map(
      (n) => n.textContent?.trim() ?? '',
    );

  const authenticate = (): void => {
    const auth = TestBed.inject(AuthService);
    auth.session.set({ access_token: 'test-token' } as never);
    auth.role.set('admin');
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should load and display plants newest-first by default', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();
    authenticate();

    expect(getRenderedNames(fixture)).toEqual(['Tulip', 'Aloe', 'Rose']);
  });

  it('should sort plants by oldest and name', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();
    authenticate();

    app.onSortChange('oldest');
    await fixture.whenStable();
    authenticate();
    expect(getRenderedNames(fixture)).toEqual(['Rose', 'Aloe', 'Tulip']);

    app.onSortChange('name-asc');
    await fixture.whenStable();
    authenticate();
    expect(getRenderedNames(fixture)).toEqual(['Aloe', 'Rose', 'Tulip']);

    app.onSortChange('name-desc');
    await fixture.whenStable();
    expect(getRenderedNames(fixture)).toEqual(['Tulip', 'Rose', 'Aloe']);
  });

  it('should require delete confirmation, stay in sync with search, and show toast', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();
    authenticate();

    app.onSearch('tul');
    await fixture.whenStable();
    expect(getRenderedNames(fixture)).toEqual(['Tulip']);

    // Request delete opens confirmation modal without issuing HTTP DELETE yet.
    app.requestDelete(samplePlants[2]);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Delete plant?');

    // Canceling leaves the plant intact.
    app.cancelDelete();
    await fixture.whenStable();
    expect(getRenderedNames(fixture)).toEqual(['Tulip']);

    // Confirming sends DELETE and updates filtered list + toast.
    app.requestDelete(samplePlants[2]);
    app.confirmDelete();

    const delReq = httpMock.expectOne(`${environment.apiUrl}3/`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
    await fixture.whenStable();

    expect(getRenderedNames(fixture)).toEqual([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No plants match "tul"');
    expect(text).toContain('Deleted "Tulip".');
    app.dismissToast();
  });

  it('should not delete plant when opening and canceling edit modal', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();
    authenticate();

    app.openEditModal(samplePlants[0]);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.modal')).not.toBeNull();

    app.closeModal();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.modal')).toBeNull();

    expect(getRenderedNames(fixture)).toEqual(['Tulip', 'Aloe', 'Rose']);
  });

  it('should update plant in place via PATCH and unwrap envelope response', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();
    authenticate();

    app.openEditModal(samplePlants[0]);
    await fixture.whenStable();

    const nameInput = (fixture.nativeElement as HTMLElement).querySelector(
      '#productName',
    ) as HTMLInputElement;
    nameInput.value = 'Garden Rose';
    nameInput.dispatchEvent(new Event('input'));
    app.savePlant();

    const patchReq = httpMock.expectOne(`${environment.apiUrl}1/`);
    expect(patchReq.request.method).toBe('PATCH');
    expect(patchReq.request.body).toEqual({
      product_name: 'Garden Rose',
      category: 'Other',
      light_requirement: '',
      watering_frequency: '',
      description: '',
      next_watering_date: null,
      last_watered_date: null,
      next_fertilizing_date: null,
      tags: [],
      inventory_status: 'owned',
      health_notes: '',
      collection: '',
      purchase_price: null,
      retail_price: null,
      compare_at_price: null,
      is_bestseller: false,
      stock_quantity: 0,
      purchase_date: null,
      location: '',
      supplier_url: '',
      wishlist_url: '',
      scientific_name: '',
    });
    patchReq.flush({
      status: 'success',
      data: { ...samplePlants[0], product_name: 'Garden Rose' },
    });
    await fixture.whenStable();

    expect(getRenderedNames(fixture)).toEqual(['Tulip', 'Aloe', 'Garden Rose']);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Updated "Garden Rose".');
    app.dismissToast();
  });

  it('should show error banner without empty-state message when initial load fails', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush('Server Error', {
      status: 500,
      statusText: 'Internal Server Error',
    });
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Failed to load plants');
    expect(text).not.toContain('There are no plants added yet');
  });
});
