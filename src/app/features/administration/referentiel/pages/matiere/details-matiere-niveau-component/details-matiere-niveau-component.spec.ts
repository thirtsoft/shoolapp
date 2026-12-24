import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DetailsMatiereNiveauComponent } from './details-matiere-niveau-component';

describe('DetailsMatiereNiveauComponent', () => {
  let component: DetailsMatiereNiveauComponent;
  let fixture: ComponentFixture<DetailsMatiereNiveauComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetailsMatiereNiveauComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DetailsMatiereNiveauComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
