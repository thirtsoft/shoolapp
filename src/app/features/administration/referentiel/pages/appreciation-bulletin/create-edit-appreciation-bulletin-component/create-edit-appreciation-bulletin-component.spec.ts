import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateEditAppreciationBulletinComponent } from './create-edit-appreciation-bulletin-component';

describe('CreateEditAppreciationBulletinComponent', () => {
  let component: CreateEditAppreciationBulletinComponent;
  let fixture: ComponentFixture<CreateEditAppreciationBulletinComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateEditAppreciationBulletinComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateEditAppreciationBulletinComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
