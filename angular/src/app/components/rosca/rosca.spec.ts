import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Rosca } from './rosca';

describe('Rosca', () => {
  let component: Rosca;
  let fixture: ComponentFixture<Rosca>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Rosca],
    }).compileComponents();

    fixture = TestBed.createComponent(Rosca);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
