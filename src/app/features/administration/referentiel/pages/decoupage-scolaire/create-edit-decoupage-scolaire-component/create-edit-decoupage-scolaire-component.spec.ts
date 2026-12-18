import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateEditDecoupageScolaireComponent } from './create-edit-decoupage-scolaire-component';

describe('CreateEditDecoupageScolaireComponent', () => {
  let component: CreateEditDecoupageScolaireComponent;
  let fixture: ComponentFixture<CreateEditDecoupageScolaireComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateEditDecoupageScolaireComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateEditDecoupageScolaireComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
