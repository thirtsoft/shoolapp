import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PeriodeScolaireListComponent } from './periode-scolaire-list-component';

describe('PeriodeScolaireListComponent', () => {
  let component: PeriodeScolaireListComponent;
  let fixture: ComponentFixture<PeriodeScolaireListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PeriodeScolaireListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PeriodeScolaireListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
