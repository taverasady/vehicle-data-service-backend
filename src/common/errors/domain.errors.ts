export class DomainError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly cause?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NetworkError extends DomainError {
  constructor(message: string, cause?: unknown) {
    super(message, 'NETWORK_ERROR', cause);
  }
}

export class XmlParseError extends DomainError {
  constructor(message: string, cause?: unknown) {
    super(message, 'XML_PARSE_ERROR', cause);
  }
}

export class TransformationError extends DomainError {
  constructor(message: string, cause?: unknown) {
    super(message, 'TRANSFORMATION_ERROR', cause);
  }
}

export class PersistenceError extends DomainError {
  constructor(message: string, cause?: unknown) {
    super(message, 'PERSISTENCE_ERROR', cause);
  }
}
