/// ============================================================
/// Module: escrow
/// Network: Sui (Testnet / Devnet)
///
/// WHAT IS THIS?
/// A "Decentralized Escrow" means two parties agree to lock funds
/// in a smart contract until a condition is met — here, the payer
/// explicitly approves releasing funds to the recipient.
///
/// HOW SUI OBJECTS WORK:
/// - Everything on Sui is an "Object" with a unique ID.
/// - Objects are OWNED by addresses (or shared/frozen).
/// - Transactions mutate objects directly — no global state mapping.
/// - Here, the Escrow is a "shared" object so both parties can interact.
///
/// OWNERSHIP MODEL USED:
/// - The Escrow object is SHARED so the payer and recipient
///   can both call functions on it without a single owner.
/// ============================================================
module escrow::escrow {
    use sui::object::{Self, UID};
    use sui::transfer;
    use sui::tx_context::{Self, TxContext};
    use sui::coin::{Self, Coin};
    use sui::sui::SUI;
    use sui::balance::{Self, Balance};
    use sui::event;

    // ============================================================
    // ERROR CODES — descriptive abort codes for debugging
    // ============================================================
    const ENotPayer: u64 = 1;           // Caller is not the payer
    const EAlreadyReleased: u64 = 2;   // Funds already released
    const EAlreadyCancelled: u64 = 3;  // Escrow already cancelled
    const EInsufficientFunds: u64 = 4; // Deposit amount is zero
    const ENotActive: u64 = 5;         // Escrow is not in active state

    // ============================================================
    // STATUS CONSTANTS — represent the lifecycle of an escrow
    // ============================================================
    const STATUS_PENDING: u8 = 0;    // Created but no funds deposited
    const STATUS_FUNDED: u8 = 1;     // Funds have been deposited
    const STATUS_RELEASED: u8 = 2;   // Funds released to recipient
    const STATUS_CANCELLED: u8 = 3;  // Escrow cancelled, funds refunded

    // ============================================================
    // CORE DATA STRUCTURE
    // The Escrow object holds all the state of a single escrow deal.
    // It's a "shared object" — accessible by both payer and recipient.
    // ============================================================
    struct Escrow has key {
        id: UID,              // Unique on-chain ID for this escrow
        payer: address,       // Who deposited / controls release
        recipient: address,   // Who receives the funds
        amount: Balance<SUI>, // The locked SUI balance
        status: u8,           // Current lifecycle status
        description: vector<u8>, // Optional memo / description
    }

    // ============================================================
    // EVENTS — emitted on every state change so off-chain systems
    // (your backend) can listen and react to them.
    // ============================================================
    struct EscrowCreated has copy, drop {
        escrow_id: address,
        payer: address,
        recipient: address,
        description: vector<u8>,
    }

    struct FundsDeposited has copy, drop {
        escrow_id: address,
        payer: address,
        amount: u64,
    }

    struct FundsReleased has copy, drop {
        escrow_id: address,
        recipient: address,
        amount: u64,
    }

    struct EscrowCancelled has copy, drop {
        escrow_id: address,
        payer: address,
        refund_amount: u64,
    }

    // ============================================================
    // FUNCTION: create_escrow
    //
    // Creates a new Escrow object in PENDING state (no funds yet).
    // The object is SHARED so both payer and recipient can interact.
    //
    // In Sui: transfer::share_object() makes the object accessible
    // to anyone, not just the creator/owner.
    // ============================================================
    public entry fun create_escrow(
        recipient: address,
        description: vector<u8>,
        ctx: &mut TxContext
    ) {
        let payer = tx_context::sender(ctx);

        // Build the Escrow object with an empty balance
        let escrow = Escrow {
            id: object::new(ctx),          // Generate a new unique UID
            payer,
            recipient,
            amount: balance::zero<SUI>(),  // Starts with zero balance
            status: STATUS_PENDING,
            description,
        };

        // Get the object address for the event BEFORE sharing
        let escrow_id = object::uid_to_address(&escrow.id);

        // Emit creation event — off-chain indexers listen for this
        event::emit(EscrowCreated {
            escrow_id,
            payer,
            recipient,
            description: escrow.description,
        });

        // SHARE the object so both parties can transact on it
        // (contrast with transfer::transfer which gives sole ownership)
        transfer::share_object(escrow);
    }

    // ============================================================
    // FUNCTION: deposit
    //
    // The payer sends SUI coins into the escrow.
    // Only callable by the payer, only when in PENDING state.
    //
    // KEY SUI CONCEPT: Coins are first-class objects.
    // The payer passes a Coin<SUI> object; we extract its balance
    // and merge it into the escrow's stored Balance<SUI>.
    // ============================================================
    public entry fun deposit(
        escrow: &mut Escrow,
        payment: Coin<SUI>,   // The payer's coin object from their wallet
        ctx: &mut TxContext
    ) {
        let caller = tx_context::sender(ctx);

        // Only the payer can deposit
        assert!(caller == escrow.payer, ENotPayer);

        // Can only deposit if not yet released or cancelled
        assert!(escrow.status != STATUS_RELEASED, EAlreadyReleased);
        assert!(escrow.status != STATUS_CANCELLED, EAlreadyCancelled);

        let deposit_amount = coin::value(&payment);
        assert!(deposit_amount > 0, EInsufficientFunds);

        // Convert the Coin to Balance and add it to escrow storage
        // coin::into_balance destroys the Coin and returns its Balance
        let payment_balance = coin::into_balance(payment);
        balance::join(&mut escrow.amount, payment_balance);

        // Update status to FUNDED
        escrow.status = STATUS_FUNDED;

        event::emit(FundsDeposited {
            escrow_id: object::uid_to_address(&escrow.id),
            payer: caller,
            amount: deposit_amount,
        });
    }

    // ============================================================
    // FUNCTION: release
    //
    // The payer approves and sends locked funds to the recipient.
    // Only the payer can call this, and escrow must be FUNDED.
    //
    // KEY SUI CONCEPT: To send SUI, we create a new Coin<SUI>
    // from the stored Balance and transfer it to the recipient.
    // ============================================================
    public entry fun release(
        escrow: &mut Escrow,
        ctx: &mut TxContext
    ) {
        let caller = tx_context::sender(ctx);

        // Authorization check — only the payer approves release
        assert!(caller == escrow.payer, ENotPayer);
        assert!(escrow.status == STATUS_FUNDED, ENotActive);

        let release_amount = balance::value(&escrow.amount);

        // Withdraw ALL balance from escrow
        let payout = coin::from_balance(
            balance::withdraw_all(&mut escrow.amount),
            ctx
        );

        // Update status BEFORE transferring (prevents re-entrancy patterns)
        escrow.status = STATUS_RELEASED;

        event::emit(FundsReleased {
            escrow_id: object::uid_to_address(&escrow.id),
            recipient: escrow.recipient,
            amount: release_amount,
        });

        // Transfer the coin to the recipient
        transfer::public_transfer(payout, escrow.recipient);
    }

    // ============================================================
    // FUNCTION: cancel
    //
    // The payer cancels and gets their money back.
    // Can only cancel if funds have NOT been released.
    // ============================================================
    public entry fun cancel(
        escrow: &mut Escrow,
        ctx: &mut TxContext
    ) {
        let caller = tx_context::sender(ctx);

        assert!(caller == escrow.payer, ENotPayer);
        assert!(escrow.status != STATUS_RELEASED, EAlreadyReleased);
        assert!(escrow.status != STATUS_CANCELLED, EAlreadyCancelled);

        let refund_amount = balance::value(&escrow.amount);

        // Withdraw all locked funds
        let refund = coin::from_balance(
            balance::withdraw_all(&mut escrow.amount),
            ctx
        );

        escrow.status = STATUS_CANCELLED;

        event::emit(EscrowCancelled {
            escrow_id: object::uid_to_address(&escrow.id),
            payer: caller,
            refund_amount,
        });

        // Refund to the payer
        transfer::public_transfer(refund, escrow.payer);
    }

    // ============================================================
    // VIEW HELPERS — read-only accessors (no state mutation)
    // These can be called from PTBs (Programmable Transactions)
    // for off-chain querying via the Sui SDK.
    // ============================================================
    public fun get_status(escrow: &Escrow): u8 { escrow.status }
    public fun get_payer(escrow: &Escrow): address { escrow.payer }
    public fun get_recipient(escrow: &Escrow): address { escrow.recipient }
    public fun get_amount(escrow: &Escrow): u64 { balance::value(&escrow.amount) }
}
