import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateEditPeriodeScolaireComponent } from './create-edit-periode-scolaire-component';

describe('CreateEditPeriodeScolaireComponent', () => {
  let component: CreateEditPeriodeScolaireComponent;
  let fixture: ComponentFixture<CreateEditPeriodeScolaireComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateEditPeriodeScolaireComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateEditPeriodeScolaireComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
