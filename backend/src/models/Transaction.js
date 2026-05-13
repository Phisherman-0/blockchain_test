// Placeholder for Transaction model
export class Transaction {
  constructor(data) {
    this.id = data.id;
    this.hash = data.hash;
    this.type = data.type;
    this.status = data.status;
  }
}
export default Transaction;
