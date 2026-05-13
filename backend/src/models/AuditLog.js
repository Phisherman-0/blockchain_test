// Placeholder for AuditLog model
export class AuditLog {
  constructor(data) {
    this.id = data.id;
    this.action = data.action;
    this.timestamp = new Date();
  }
}
export default AuditLog;
