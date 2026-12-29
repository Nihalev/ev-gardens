import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../environments/environment';
import { App } from './app';
import { Plant } from './models/plant.model';

describe('App', () => {
  let httpMock: HttpTestingController;

  const samplePlants: Plant[] = [
    { id: 1, product_name: 'Rose', product_image: 'data:image/png;base64,rose' },
    { id: 2, product_name: 'Tulip', product_image: 'data:image/png;base64,tulip' },
  ];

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

  it('should load and display plants', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const req = httpMock.expectOne(environment.apiUrl);
    req.flush(samplePlants);
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const names = Array.from(el.querySelectorAll('.name')).map((node) => node.textContent?.trim());
    // Displayed newest-first (reversed)
    expect(names).toEqual(['Tulip', 'Rose']);
  });

  it('should filter plants and stay in sync after delete', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();

    app.onSearch('tul');
    await fixture.whenStable();
    let names = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.name')).map(
      (n) => n.textContent?.trim(),
    );
    expect(names).toEqual(['Tulip']);

    app.removePlant(2);
    const delReq = httpMock.expectOne(`${environment.apiUrl}2/`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);
    await fixture.whenStable();

    names = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.name')).map((n) =>
      n.textContent?.trim(),
    );
    expect(names).toEqual([]);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No plants match "tul"');
  });

  it('should not delete plant when opening and canceling edit modal', async () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush(samplePlants);
    await fixture.whenStable();

    app.openEditModal(samplePlants[0]);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.modal')).not.toBeNull();

    app.closeModal();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.modal')).toBeNull();

    // No DELETE request should have been issued (verified in afterEach)
    const names = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.name')).map(
      (n) => n.textContent?.trim(),
    );
    expect(names).toEqual(['Tulip', 'Rose']);
  });

  it('should show error state when initial load fails', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    httpMock.expectOne(environment.apiUrl).flush('Server Error', {
      status: 500,
      statusText: 'Internal Server Error',
    });
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Failed to load plants');
  });
});
