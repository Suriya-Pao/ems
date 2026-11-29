import { requiredApprover } from './deferral.service.js';

describe('Criticality A policy', () => {
  const due = new Date('2027-01-01T00:00:00.000Z');

  it('routes the first request at 30 days to a supervisor', () => {
    expect(requiredApprover('A', due, new Date('2027-01-31T00:00:00.000Z'), 0)).toBe('supervisor');
  });

  it('routes more than 30 days to a department manager', () => {
    expect(requiredApprover('A', due, new Date('2027-02-01T00:00:00.000Z'), 0)).toBe('department_manager');
  });

  it('allows one repeat deferral within 30 days through a supervisor', () => {
    expect(requiredApprover('A', due, new Date('2027-01-20T00:00:00.000Z'), 1)).toBe('supervisor');
  });

  it('routes a further repeat in the same cycle to a department manager', () => {
    expect(requiredApprover('A', due, new Date('2027-01-25T00:00:00.000Z'), 2)).toBe('department_manager');
  });

  it('routes a B or C request to a supervisor under the stated assumption', () => {
    expect(requiredApprover('B', due, new Date('2027-02-01T00:00:00.000Z'), 0)).toBe('supervisor');
    expect(requiredApprover('C', due, new Date('2027-02-01T00:00:00.000Z'), 0)).toBe('supervisor');
  });
});
