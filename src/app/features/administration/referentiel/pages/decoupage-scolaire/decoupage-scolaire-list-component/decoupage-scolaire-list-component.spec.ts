import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DecoupageScolaireListComponent } from './decoupage-scolaire-list-component';

describe('DecoupageScolaireListComponent', () => {
  let component: DecoupageScolaireListComponent;
  let fixture: ComponentFixture<DecoupageScolaireListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DecoupageScolaireListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DecoupageScolaireListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
