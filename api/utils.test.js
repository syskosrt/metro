const { nextTimeFromNow } = require('./utils');

describe('nextTimeFromNow', () => {
  const RealDate = Date;
  beforeAll(() => {
    // Fige l'heure à 2025-09-17T12:00:00.000Z
    global.Date = class extends RealDate {
      constructor(...args) {
        if (args.length === 0) {
          return new RealDate('2025-09-17T12:00:00.000Z');
        }
        return new RealDate(...args);
      }
    };
  });
  afterAll(() => {
    global.Date = RealDate;
  });

  it('retourne +3 min au bon format pour headway=3', () => {
    expect(nextTimeFromNow(3)).toBe('12:03');
  });

  it('retourne +3 min par défaut si headway non précisé', () => {
    expect(nextTimeFromNow()).toBe('12:03');
  });

  it('lève une erreur si headway <= 0', () => {
    expect(() => nextTimeFromNow(0)).toThrow();
    expect(() => nextTimeFromNow(-2)).toThrow();
  });
});

