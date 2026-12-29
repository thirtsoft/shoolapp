import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AppreciationBulletinListComponent } from './appreciation-bulletin-list-component';

describe('AppreciationBulletinListComponent', () => {
  let component: AppreciationBulletinListComponent;
  let fixture: ComponentFixture<AppreciationBulletinListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppreciationBulletinListComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AppreciationBulletinListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
