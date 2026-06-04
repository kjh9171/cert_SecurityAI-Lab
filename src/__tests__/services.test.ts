import { 
  UserServiceImpl, 
  ScanServiceImpl, 
  LogServiceImpl,
  ReportServiceImpl, 
  AnomalyServiceImpl 
} from '@/services/admin';

describe('Service Layer Integration', () => {
  test('S1: All service implementations can be instantiated', () => {
    const userService = new UserServiceImpl();
    const scanService = new ScanServiceImpl();
    const logService = new LogServiceImpl();
    const reportService = new ReportServiceImpl();
    const anomalyService = new AnomalyServiceImpl();

    expect(userService).toBeDefined();
    expect(scanService).toBeDefined();
    expect(logService).toBeDefined();
    expect(reportService).toBeDefined();
    expect(anomalyService).toBeDefined();
  });
});
