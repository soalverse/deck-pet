var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { websocketMask, websocketUnmask } = require("http");
    var {
      types: { isAnyArrayBuffer }
    } = require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module2.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module2.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension) => {
        let configurations = extensions[extension];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http = require("http");
    var net = require("net");
    var querystring = require("querystring");
    var tls = require("tls");
    var { randomBytes, createHash } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL } = require("url");
    var PerMessageDeflate = require_permessage_deflate();
    var Receiver = require_receiver();
    var Sender = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate.extensionName]) {
          this._extensions[PerMessageDeflate.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream(ws2, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws2.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws2.pause();
      });
      ws2.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws2.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws2.readyState === ws2.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws2.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws2.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws2.terminate();
      };
      duplex._final = function(callback) {
        if (ws2.readyState === ws2.CONNECTING) {
          ws2.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws2._socket === null) return;
        if (ws2._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws2._socket.once("finish", function finish() {
            callback();
          });
          ws2.close();
        }
      };
      duplex._read = function() {
        if (ws2.isPaused) ws2.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws2.readyState === ws2.CONNECTING) {
          ws2.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws2.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http = require("http");
    var { Duplex } = require("stream");
    var { createHash } = require("crypto");
    var extension = require_extension();
    var PerMessageDeflate = require_permessage_deflate();
    var subprotocol = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate.extensionName]);
              extensions[PerMessageDeflate.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws2 = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws2._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate.extensionName]) {
          const params = extensions[PerMessageDeflate.extensionName].params;
          const value = extension.format({
            [PerMessageDeflate.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws2._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws2.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws2);
          ws2.on("close", () => {
            this.clients.delete(ws2);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws2, req);
      }
    };
    module2.exports = WebSocketServer;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// node_modules/ws/index.js
var require_ws = __commonJS({
  "node_modules/ws/index.js"(exports2, module2) {
    "use strict";
    var createWebSocketStream = require_stream();
    var extension = require_extension();
    var PerMessageDeflate = require_permessage_deflate();
    var Receiver = require_receiver();
    var Sender = require_sender();
    var subprotocol = require_subprotocol();
    var WebSocket2 = require_websocket();
    var WebSocketServer = require_websocket_server();
    WebSocket2.createWebSocketStream = createWebSocketStream;
    WebSocket2.extension = extension;
    WebSocket2.PerMessageDeflate = PerMessageDeflate;
    WebSocket2.Receiver = Receiver;
    WebSocket2.Sender = Sender;
    WebSocket2.Server = WebSocketServer;
    WebSocket2.subprotocol = subprotocol;
    WebSocket2.WebSocket = WebSocket2;
    WebSocket2.WebSocketServer = WebSocketServer;
    module2.exports = WebSocket2;
  }
});

// src/pet.js
var require_pet = __commonJS({
  "src/pet.js"(exports2, module2) {
    var PER_HOUR = { food: -8, fun: -6, energy: -5, clean: -4 };
    var SLEEP_ENERGY_PER_HOUR = 25;
    var FLOOR = 5;
    var clamp = (n) => Math.max(FLOOR, Math.min(100, n));
    var newPet = (now) => ({ food: 80, fun: 80, energy: 80, clean: 90, asleep: false, xp: 0, best: 0, updated: now });
    function advance2(pet2, now) {
      const hours = Math.max(0, now - pet2.updated) / 36e5;
      const next = { ...pet2, updated: now };
      for (const [need, rate] of Object.entries(PER_HOUR)) {
        next[need] = clamp(pet2[need] + hours * (need === "energy" && pet2.asleep ? SLEEP_ENERGY_PER_HOUR : rate));
      }
      return next;
    }
    var restUntil = (pet2, now) => ({ ...pet2, energy: pet2.asleep ? advance2(pet2, now).energy : pet2.energy, updated: now });
    var isNight2 = (date) => date.getHours() >= 22 || date.getHours() < 7;
    function mood2(pet2) {
      if (pet2.asleep) return "asleep";
      if (Math.min(pet2.food, pet2.fun, pet2.energy, pet2.clean) < 25) return "sad";
      return (pet2.food + pet2.fun + pet2.energy + pet2.clean) / 4 > 65 ? "happy" : "okay";
    }
    var EFFECTS = {
      feed: { food: 25 },
      treat: { food: 8, fun: 12, clean: -4 },
      game: { energy: -10, food: -4 },
      // the fun comes from the game score
      catnip: { fun: 15, energy: -5 },
      pet: { fun: 10 },
      wash: { clean: 100 }
    };
    var DAILY_XP = 30;
    var LEVEL_STEP = 244;
    var xpForNext = (level) => level * LEVEL_STEP;
    var dayOf = (time) => new Date(time).toLocaleDateString("en-CA");
    var xpToday = (pet2) => pet2.xpDay === dayOf(pet2.updated) ? pet2.xpToday : 0;
    var fullDay = (pet2) => xpToday(pet2) >= DAILY_XP;
    function gainXp(pet2, amount) {
      const gained = Math.min(amount, DAILY_XP - xpToday(pet2));
      return { ...pet2, xp: (pet2.xp || 0) + gained, xpToday: xpToday(pet2) + gained, xpDay: dayOf(pet2.updated) };
    }
    function levelInfo2(xp = 0) {
      let level = 1;
      let into = xp;
      while (into >= xpForNext(level)) {
        into -= xpForNext(level);
        level++;
      }
      return { level, progress: into / xpForNext(level) };
    }
    function earnedXp(before, after, action) {
      if (action === "pet") return 2;
      const need = { feed: "food", treat: "food", wash: "clean" }[action];
      return need ? Math.max(2, Math.round((after[need] - before[need]) / 3)) : 0;
    }
    function wants2(pet2) {
      if (pet2.asleep) return "dream";
      const needs = [["feed", pet2.food], ["wash", pet2.clean], ["nap", pet2.energy], ["game", pet2.fun]].sort((a, b) => a[1] - b[1]);
      const [button, value] = needs[0];
      return value < 75 ? button : "love";
    }
    function mostNeeded2(pet2) {
      if (pet2.asleep || pet2.energy < 25) return "nap";
      const [need, value] = [["food", pet2.food], ["clean", pet2.clean]].sort((a, b) => a[1] - b[1])[0];
      return value < 75 ? { food: "feed", clean: "wash" }[need] : "pet";
    }
    var MEALS_IN_A_ROW = 10;
    var MEAL_BREAK_MS = 2 * 6e4;
    function act2(before, action) {
      const eating = action === "feed" || action === "treat";
      const recent = before.updated - (before.lastMeal || 0) < MEAL_BREAK_MS ? before.meals || 0 : 0;
      if (eating && recent >= MEALS_IN_A_ROW) return { pet: { ...before, asleep: false }, reaction: "full" };
      const pet2 = eating ? { ...before, meals: recent + 1, lastMeal: before.updated } : { ...before, meals: 0 };
      if (action === "nap") return { pet: { ...pet2, asleep: !pet2.asleep }, reaction: pet2.asleep ? "wake" : "nap" };
      if (action === "game" && pet2.energy < 15) return { pet: pet2, reaction: "tired" };
      const next = { ...pet2, asleep: false };
      for (const [need, amount] of Object.entries(EFFECTS[action] || {})) next[need] = clamp(next[need] + amount);
      return { pet: gainXp(next, earnedXp(pet2, next, action)), reaction: action };
    }
    var finishGame2 = (pet2, score) => gainXp({ ...pet2, fun: clamp(pet2.fun + Math.min(40, 5 + score * 2)), best: Math.max(pet2.best || 0, score) }, score);
    module2.exports = { newPet, advance: advance2, restUntil, act: act2, finishGame: finishGame2, levelInfo: levelInfo2, xpToday, fullDay, DAILY_XP, wants: wants2, mostNeeded: mostNeeded2, mood: mood2, isNight: isNight2 };
  }
});

// src/canvas.js
var require_canvas = __commonJS({
  "src/canvas.js"(exports2, module2) {
    var zlib = require("node:zlib");
    var CRC = Array.from({ length: 256 }, (_, n) => {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      return c >>> 0;
    });
    function chunk(type, data) {
      const body = Buffer.concat([Buffer.from(type), data]);
      let crc = 4294967295;
      for (const b of body) crc = CRC[(crc ^ b) & 255] ^ crc >>> 8;
      const out2 = Buffer.alloc(body.length + 8);
      out2.writeUInt32BE(data.length, 0);
      body.copy(out2, 4);
      out2.writeUInt32BE((crc ^ 4294967295) >>> 0, body.length + 4);
      return out2;
    }
    var rgb = (hex) => (4278190080 | parseInt(hex.slice(1), 16)) >>> 0;
    var Canvas2 = class _Canvas {
      // Without a fill colour the canvas starts out transparent.
      constructor(w, h, fill) {
        this.w = w;
        this.h = h;
        this.px = new Uint32Array(w * h).fill(fill ? rgb(fill) : 0);
      }
      rect(x, y, w, h, color) {
        const c = rgb(color);
        const [x0, y0] = [Math.max(0, Math.round(x)), Math.max(0, Math.round(y))];
        const [x1, y1] = [Math.min(this.w, Math.round(x + w)), Math.min(this.h, Math.round(y + h))];
        for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.px[j * this.w + i] = c;
      }
      disc(cx, cy, r, color) {
        for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.5) this.rect(cx + x, cy + y, 1, 1, color);
      }
      // Draws rows of characters; each character is looked up in the palette, others are clear.
      art(rows, x, y, palette, s = 1) {
        rows.forEach((row, j) => [...row].forEach((ch, i) => {
          if (palette[ch]) this.rect(x + i * s, y + j * s, s, s, palette[ch]);
        }));
      }
      // Colours the empty cells touching the drawing, for a glowing edge.
      glow(color, cell) {
        const before = this.px.slice();
        const filled = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && before[y * this.w + x];
        for (let y = 0; y < this.h; y += cell) for (let x = 0; x < this.w; x += cell) {
          if (!filled(x, y) && (filled(x - cell, y) || filled(x + cell, y) || filled(x, y - cell) || filled(x, y + cell))) this.rect(x, y, cell, cell, color);
        }
      }
      crop(x, y, w, h) {
        const out2 = new _Canvas(w, h);
        for (let j = 0; j < h; j++) out2.px.set(this.px.subarray((y + j) * this.w + x, (y + j) * this.w + x + w), j * w);
        return out2;
      }
      png(scale = 1) {
        const [w, h] = [this.w * scale, this.h * scale];
        const raw = Buffer.alloc((w * 4 + 1) * h);
        for (let y = 0; y < h; y++) {
          let o = y * (w * 4 + 1) + 1;
          for (let x = 0; x < w; x++) {
            const c = this.px[Math.floor(y / scale) * this.w + Math.floor(x / scale)];
            raw[o++] = c >> 16 & 255;
            raw[o++] = c >> 8 & 255;
            raw[o++] = c & 255;
            raw[o++] = c >>> 24;
          }
        }
        const head = Buffer.alloc(13);
        head.writeUInt32BE(w, 0);
        head.writeUInt32BE(h, 4);
        head[8] = 8;
        head[9] = 6;
        return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
      }
    };
    module2.exports = { Canvas: Canvas2 };
  }
});

// src/shapes.js
var require_shapes = __commonJS({
  "src/shapes.js"(exports2, module2) {
    var ell = (cx, cy, rx, ry) => (u, v) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1;
    var seg = (x1, y1, x2, y2, r) => (u, v) => {
      const [dx, dy] = [x2 - x1, y2 - y1];
      const t = Math.max(0, Math.min(1, ((u - x1) * dx + (v - y1) * dy) / (dx * dx + dy * dy || 1)));
      return (u - x1 - t * dx) ** 2 + (v - y1 - t * dy) ** 2 <= r * r;
    };
    var tri = ([ax, ay], [bx, by], [cx, cy]) => (u, v) => {
      const side = (x1, y1, x2, y2) => (x2 - x1) * (v - y1) - (y2 - y1) * (u - x1);
      const s = [side(ax, ay, bx, by), side(bx, by, cx, cy), side(cx, cy, ax, ay)];
      return s.every((n) => n >= 0) || s.every((n) => n <= 0);
    };
    var any = (...shapes) => (u, v) => shapes.some((f) => f(u, v));
    var mirror = (f) => (u, v) => f(u, v) || f(48 - u, v);
    function painter(c, x, y, k, cell, outline, warp) {
      const n = Math.ceil(48 * k / cell) + 2;
      let clip = null;
      const mask = (shape) => {
        const m = new Uint8Array(n * n);
        for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
          const [u, v] = warp((i - 0.5) * cell / k, (j - 0.5) * cell / k);
          if (shape(u, v)) m[j * n + i] = 1;
        }
        return m;
      };
      const dot = (i, j, color) => c.rect(x + (i - 1) * cell, y + (j - 1) * cell, cell, cell, color);
      const each = (fn) => {
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) fn(i, j, j * n + i);
      };
      return {
        // A body part: filled, with a dark outline, and later details stay inside it.
        part(shape, color) {
          const m = mask(shape);
          each((i, j, at) => {
            if (m[at]) dot(i, j, color);
            else if (i && m[at - 1] || i < n - 1 && m[at + 1] || j && m[at - n] || j < n - 1 && m[at + n]) dot(i, j, outline);
          });
          clip = m;
        },
        detail(shape, color, free) {
          const m = mask(shape);
          each((i, j, at) => {
            if (m[at] && (free || clip[at])) dot(i, j, color);
          });
        }
      };
    }
    function placed(p, place) {
      let put = (f) => f;
      if (place) {
        const [cos, sin] = [Math.cos(place.turn), Math.sin(place.turn)];
        put = (f) => (u, v) => {
          const [a, b] = [u - place.x, v - place.y];
          return f(24 + a * cos + b * sin, 19 - a * sin + b * cos);
        };
      }
      const part = (f, color) => p.part(put(f), color);
      const detail = (f, color, free) => p.detail(put(f), color, free);
      return { part, detail };
    }
    function eyes(detail, look, { x = 19, y = 19, iris, dark, line, lid }) {
      if (look === "happy") detail(mirror(any(seg(x - 2, y + 1, x, y - 1, 0.6), seg(x, y - 1, x + 2, y + 1, 0.6))), line);
      else if (look === "shut") detail(mirror(any(seg(x - 2, y, x, y + 1.2, 0.6), seg(x, y + 1.2, x + 2, y, 0.6))), line);
      else {
        const big = look === "wide" || look === "huge" ? 0.4 : 0;
        const [rx, ry] = { wide: [0.9, 1.5], huge: [2, 2.4] }[look] || [1.5, 2];
        detail(mirror(ell(x, y, 2.1 + big, 2.5 + big)), iris);
        detail(mirror(ell(x, y, rx, ry)), dark);
        detail(any(ell(x - 0.6, y - 1, 0.7, 0.7), ell(48 - x - 0.6, y - 1, 0.7, 0.7)), "#ffffff");
        if (look === "cross") detail(mirror(tri([x - 3.2, y - 4.4], [x + 3.4, y - 4.4], [x + 3.4, y + 0.2])), lid);
        if (look === "sad") detail(mirror(tri([x - 3.2, y - 4.4], [x + 3.4, y - 4.4], [x - 3.2, y - 0.4])), lid);
      }
    }
    module2.exports = { ell, seg, tri, any, mirror, painter, placed, eyes };
  }
});

// src/simba.js
var require_simba = __commonJS({
  "src/simba.js"(exports2, module2) {
    var { ell, seg, tri, any, mirror, placed } = require_shapes();
    var INK = "#4a2413";
    var FUR = { base: "#e8923c", light: "#f6b562", stripe: "#bf5f1e", cream: "#ffe9c9", white: "#fffaf0", ear: "#f3a6a0", nose: "#e8788a", shade: "#d07a2c" };
    function head(p, pose, place) {
      const { part, detail } = placed(p, place);
      const flat = pose.ears === "flat";
      const ear = flat ? [[12, 18], [5, 10], [20, 10]] : [[11.6, 17], [12, 2.5], [22.5, 10]];
      const inner = flat ? [[12.5, 15.5], [7.5, 11], [17, 11]] : [[13.4, 13], [13.6, 5.5], [19, 10]];
      part(any(ell(24, 19.5, 13, 10.2), mirror(tri(...ear))), FUR.base);
      detail(mirror(tri(...inner)), FUR.ear);
      detail(ell(24, 11.5, 7, 3), FUR.light);
      detail(any(seg(24, 9.5, 24, 13.5, 0.75), mirror(seg(20.6, 9.8, 21.2, 13.2, 0.7)), mirror(seg(17.4, 11.4, 18.4, 13.6, 0.6))), FUR.stripe);
      detail(mirror(any(seg(10, 18.5, 14, 19.6, 0.7), seg(10, 22.4, 14, 22.6, 0.7))), FUR.stripe);
      detail(mirror(ell(19, 18.8, 3.3, 3.5)), FUR.light);
      detail(mirror(seg(21.9, 17, 22.4, 21, 0.6)), FUR.cream);
      detail(any(mirror(ell(21.8, 25, 3.3, 2.7)), ell(24, 27, 3, 2.4)), FUR.white);
      const eyes = pose.eyes;
      if (eyes === "open" || eyes === "sad" || eyes === "cross" || eyes === "wide" || eyes === "huge") {
        const big = eyes === "wide" || eyes === "huge" ? 0.4 : 0;
        detail(mirror(ell(19, 19, 2.3 + big, 2.7 + big)), INK);
        detail(mirror(ell(19, 19, 1.7 + big, 2.1 + big)), "#e2b23c");
        detail(mirror(ell(19.1, 19, { wide: 0.8, huge: 1.9 }[eyes] || 1.35, { wide: 1.5, huge: 2.3 }[eyes] || 1.9)), "#1d0f0a");
        detail(any(ell(18.4, 18, 0.65, 0.65), ell(28.4, 18, 0.65, 0.65)), "#ffffff");
        if (eyes === "cross") detail(mirror(tri([15.8, 14.6], [22.4, 14.6], [22.4, 19.2])), FUR.base);
        if (eyes === "sad") detail(mirror(tri([15.8, 14.6], [22.4, 14.6], [15.8, 18.6])), FUR.base);
      } else if (eyes === "happy") detail(mirror(any(seg(17, 20, 19, 18, 0.55), seg(19, 18, 21, 20, 0.55))), INK);
      else detail(mirror(any(seg(17, 19, 19, 20.2, 0.55), seg(19, 20.2, 21, 19, 0.55))), INK);
      detail(tri([22.2, 22.3], [25.8, 22.3], [24, 24.6]), FUR.nose);
      if (pose.mouth === "open") {
        detail(ell(24, 26.6, 1.7, 1.7), INK);
        detail(ell(24, 27.2, 1, 0.8), "#ff7d8f");
      } else if (pose.mouth === "frown") detail(any(mirror(seg(22, 27.2, 23.6, 26, 0.45))), INK);
      else detail(any(seg(24, 24.6, 24, 25.4, 0.4), mirror(any(seg(24, 25.4, 23, 26.4, 0.4), seg(23, 26.4, 21.4, 25.6, 0.4)))), INK);
      detail(mirror(any(seg(17, 24.4, 8.5, 23.2, 0.3), seg(17, 26, 9, 27.4, 0.3))), "#fff3dd", true);
    }
    function sitting(p, pose) {
      const sway = pose.tail || 0;
      p.part(any(seg(32, 43.5, 40, 42, 2.1), seg(40, 42, 42.5, 35, 2.1), seg(42.5, 35, 40.5 + sway, 29, 2)), FUR.base);
      p.detail(any(seg(37, 40, 38, 46, 0.8), seg(40, 38, 46, 39, 0.8), seg(39, 34, 46, 34, 0.8)), FUR.stripe);
      p.detail(ell(40.5 + sway, 28, 3, 2), FUR.stripe);
      p.part((u, v) => v <= 46 && any(ell(24, 38, 11.5, 11), ell(16, 42, 5.5, 4.6), ell(32, 42, 5.5, 4.6))(u, v), FUR.base);
      p.detail(mirror(any(seg(12, 33, 16, 34, 0.75), seg(11, 37, 15.5, 37.6, 0.75), seg(10, 41, 14, 41.4, 0.75))), FUR.stripe);
      const lift = pose.step || 0;
      const leg = (x, up) => {
        p.part(any(seg(x, 34, x, 43 - up, 2.7), ell(x, 44.3 - up, 3.5, 1.9)), FUR.light);
        p.detail(any(seg(x - 3, 36, x + 3, 36.4, 0.6), seg(x - 3, 39, x + 3, 39.4, 0.6)), FUR.stripe);
        p.detail(any(seg(x - 1.1, 44.4 - up, x - 1.1, 46, 0.35), seg(x + 1.1, 44.4 - up, x + 1.1, 46, 0.35)), FUR.shade);
      };
      leg(20, lift === 1 ? 2 : 0);
      leg(28, lift === 2 ? 2 : 0);
      p.detail(any(ell(24, 31.5, 5.5, 4.5), tri([19.5, 34], [28.5, 34], [24, 39.5]), mirror(tri([19, 32], [22, 34], [20.4, 37.4]))), FUR.cream, true);
      head(p, pose, pose.head);
    }
    function sleeping(p, pose) {
      p.part(any(seg(41, 40, 45, 43, 1.8), seg(45, 43, 38, 45, 1.8)), FUR.base);
      p.detail(any(seg(44, 40, 46, 45, 0.8), seg(40, 42, 41, 47, 0.8)), FUR.stripe);
      p.part(any(seg(22, 25, 6, 17.5, 2.6), ell(4.8, 17, 3, 2.8)), FUR.light);
      p.detail(any(seg(17, 19, 15, 25, 0.7), seg(13, 17, 11, 23, 0.7)), FUR.stripe);
      p.detail(any(ell(4.6, 17.8, 1.1, 0.9), ell(3, 15.8, 0.6, 0.6), ell(4.8, 15.2, 0.6, 0.6), ell(6.5, 15.8, 0.6, 0.6)), FUR.ear);
      p.part(any(ell(32, 32, 13.5, 8.6), ell(25, 31, 8, 7.6)), FUR.base);
      p.detail(ell(31, 28.5, 11, 4), FUR.cream);
      p.detail(any(seg(28, 35, 29, 42, 0.8), seg(33, 35, 34, 42, 0.8), seg(38, 34, 39.5, 41, 0.8), seg(42, 31, 46, 33, 0.8)), FUR.stripe);
      p.part(any(seg(39, 28, 41, 21, 2.6), ell(41.3, 19.6, 2.8, 2.4)), FUR.light);
      p.detail(seg(36, 25, 44, 25.5, 0.7), FUR.stripe);
      p.part(any(seg(27, 34, 25, 42, 2.6), ell(24.6, 43.4, 3.2, 2.3)), FUR.light);
      p.detail(any(seg(22, 37, 30, 37.6, 0.7), seg(22, 40, 30, 40.4, 0.6)), FUR.stripe);
      head(p, { ...pose, eyes: pose.awake ? "happy" : "shut", mouth: "smile" }, { x: 15.5, y: 31.5, turn: Math.PI * 0.87 });
    }
    module2.exports = { outline: INK, head, sitting, sleeping };
  }
});

// src/cleo.js
var require_cleo = __commonJS({
  "src/cleo.js"(exports2, module2) {
    var { ell, seg, tri, any, mirror, placed, eyes } = require_shapes();
    var DARK = "#0d0c12";
    var FUR = { base: "#30303a", shine: "#474756", tan: "#d99a55", white: "#fff6e6", shade: "#d8c4a4", tongue: "#f0788a" };
    function head(p, pose, place) {
      const { part, detail } = placed(p, place);
      part(any(ell(24, 18.6, 11.8, 9.8), ell(24, 25, 8, 5.6)), FUR.base);
      detail(ell(24, 11, 6, 1.6), FUR.shine);
      detail(any(mirror(ell(17.2, 24.6, 3.6, 4.6)), ell(24, 26.6, 8.4, 4.4)), FUR.white);
      detail(mirror(seg(20.3, 21.6, 19.6, 23.4, 1)), FUR.tan);
      detail(any(tri([19.6, 18], [28.4, 18], [24, 27]), ell(24, 20, 2.6, 3)), FUR.base);
      detail(mirror(ell(19.6, 13.9, 1.9, 1.4)), FUR.tan);
      eyes(detail, pose.eyes, { x: 18.6, y: 18.4, iris: "#a8703a", dark: DARK, line: "#f4dcb8", lid: FUR.base });
      if (pose.mouth === "frown") detail(any(seg(24, 25, 24, 26.4, 0.4), mirror(seg(24, 26.4, 21, 28, 0.5))), DARK);
      else {
        const open = pose.mouth === "open";
        detail(any(mirror(seg(18.6, 25.2, 20.8, 27, 0.55)), ell(24, open ? 27.6 : 27, 3.8, open ? 2.4 : 1.7)), DARK);
        detail(ell(24, open ? 28.8 : 28.2, 2, open ? 2.2 : 1.5), FUR.tongue);
      }
      detail(ell(24, 23.7, 2.7, 1.9), DARK);
      detail(ell(23.2, 23, 0.8, 0.5), "#8c8ca0");
      const low = pose.ears === "flat" ? 2.5 : 0;
      for (const side of [(f) => f, (f) => (u, v) => f(48 - u, v)]) {
        part(side(any(seg(14.8, 12.4, 12.2, 15 + low, 2.1), seg(12.2, 15 + low, 10.8, 23.4 + low, 2.4))), FUR.base);
        detail(side(seg(13.8, 18 + low, 12.8, 24.6 + low, 0.8)), FUR.tan);
      }
    }
    var leg = (p, x, up) => {
      p.part(any(seg(x, 34, x, 43 - up, 2.8), ell(x, 44.2 - up, 3.7, 2)), FUR.white);
      p.detail((u, v) => v < 38.5, FUR.tan);
      p.detail((u, v) => v < 34.5, FUR.base);
      p.detail(any(seg(x - 1.2, 44.4 - up, x - 1.2, 46, 0.35), seg(x + 1.2, 44.4 - up, x + 1.2, 46, 0.35)), DARK);
    };
    function sitting(p, pose) {
      const sway = (pose.tail || 0) * 1.6;
      p.part(any(seg(33, 42, 39.5, 38, 2.2), seg(39.5, 38, 40.5 + sway, 31, 1.9)), FUR.base);
      p.detail(ell(40.5 + sway, 29.6, 2.4, 1.6), FUR.tan);
      p.part((u, v) => v <= 46 && any(ell(24, 37.5, 11.5, 11), ell(15.6, 42, 5.6, 4.6), ell(32.4, 42, 5.6, 4.6))(u, v), FUR.base);
      p.detail(mirror(ell(13, 44.8, 3.6, 1.8)), FUR.tan);
      leg(p, 20, pose.step === 1 ? 2 : 0);
      leg(p, 28, pose.step === 2 ? 2 : 0);
      p.detail(mirror(any(seg(16.6, 31, 24, 36.4, 1.9), tri([20, 33], [24, 33], [24, 39]))), FUR.white, true);
      head(p, pose, pose.head);
    }
    function sleeping(p, pose) {
      p.part(any(seg(41, 38, 45, 42, 1.9), seg(45, 42, 39, 45, 1.8)), FUR.base);
      p.part(any(ell(32, 32, 13.5, 8.8), ell(25, 31, 8, 7.8)), FUR.base);
      p.detail(any(seg(21, 25, 27, 29, 2), seg(27, 29, 23, 35, 1.7)), FUR.white);
      p.detail(ell(36, 29, 6, 2.6), FUR.shine);
      for (const [x1, y1, x2, y2, x3, y3] of [[26, 28, 27, 19, 21.5, 17.5], [39, 28, 41, 20, 36, 18]]) {
        p.part(any(seg(x1, y1, x2, y2, 2.6), seg(x2, y2, x3, y3, 2.5)), FUR.tan);
        p.detail(any(seg(x2, y2 - 1, x3, y3, 2.6)), FUR.white);
        p.detail(any(seg(x3 - 2.4, y3 - 0.8, x3 - 1, y3 - 0.6, 0.35), seg(x3 - 2.4, y3 + 1, x3 - 1, y3 + 1, 0.35)), DARK);
      }
      head(p, { ...pose, eyes: pose.awake ? "happy" : "shut", mouth: "smile" }, { x: 15.5, y: 31.5, turn: Math.PI * 0.87 });
    }
    module2.exports = { outline: "#85859c", head, sitting, sleeping };
  }
});

// src/bunny.js
var require_bunny = __commonJS({
  "src/bunny.js"(exports2, module2) {
    var { ell, seg, tri, any, mirror, placed, eyes } = require_shapes();
    var DARK = "#3a2630";
    var FUR = { base: "#f1dfcf", white: "#fffaf4", patch: "#c99a78", ear: "#f5a9b4", nose: "#ee7f95", shade: "#d9bfa9" };
    function head(p, pose, place) {
      const { part, detail } = placed(p, place);
      if (pose.ears === "flat") {
        part(mirror(any(seg(17, 13, 9.5, 15, 2.7), seg(9.5, 15, 7.6, 24, 2.7))), FUR.base);
        detail(mirror(seg(9.4, 17, 7.8, 23.6, 1.2)), FUR.ear);
      } else {
        part(seg(19, 13, 17, 5.4, 2.9), FUR.base);
        detail(seg(18.7, 12, 17.2, 6, 1.3), FUR.ear);
        part(any(seg(29, 13, 31.4, 6.2, 2.8), seg(31.4, 6.2, 37.4, 9.8, 2.7)), FUR.patch);
        detail(seg(33.6, 8.4, 37.4, 10.6, 1.2), FUR.ear);
      }
      part(any(ell(24, 19.6, 11.4, 8.8), mirror(ell(17.6, 23.2, 5, 4.4))), FUR.base);
      detail(ell(31.4, 15, 5.4, 6), FUR.patch);
      detail(any(mirror(ell(21.6, 24, 3.4, 2.8)), ell(24, 26, 3, 2)), FUR.white);
      detail(mirror(ell(14.8, 23.2, 1.9, 1.2)), FUR.ear);
      eyes(detail, pose.eyes, { x: 18.6, y: 18.6, iris: "#7a4a3a", dark: DARK, line: DARK, lid: FUR.base });
      if (pose.mouth === "frown") detail(mirror(seg(24, 25, 22, 26.4, 0.45)), DARK);
      else {
        if (pose.mouth === "open") detail(ell(24, 26, 2, 1.8), DARK);
        detail(any(seg(24, 23.6, 24, 24.8, 0.4), mirror(any(seg(24, 25, 22, 25.4, 0.45), seg(22, 25.4, 20.4, 24, 0.45)))), DARK);
        detail((u, v) => Math.abs(u - 24) < 1.2 && v > 25.2 && v < 27.2, "#ffffff");
      }
      detail(tri([22.2, 21.6], [25.8, 21.6], [24, 23.8]), FUR.nose);
    }
    function sitting(p, pose) {
      p.part(ell(35.6 + (pose.tail || 0) * 0.5, 40, 4, 3.8), FUR.white);
      p.part((u, v) => v <= 46 && any(ell(24, 37.6, 10.6, 10), ell(16.4, 41, 5.4, 5.4), ell(31.6, 41, 5.4, 5.4))(u, v), FUR.base);
      p.detail(ell(24, 37, 6, 8), FUR.white);
      p.detail(ell(33.6, 38, 3, 4), FUR.patch);
      const lift = pose.step || 0;
      for (const [x, up] of [[16.8, lift === 1 ? 2 : 0], [31.2, lift === 2 ? 2 : 0]]) {
        p.part(ell(x, 44 - up, 4.8, 2.1), FUR.white);
        p.detail(any(seg(x - 1.4, 43.4 - up, x - 1.4, 45.4 - up, 0.35), seg(x + 1.4, 43.4 - up, x + 1.4, 45.4 - up, 0.35)), FUR.shade);
      }
      p.part(mirror(any(seg(18, 32.4, 21.6, 36.2, 2.1), ell(21.8, 36.6, 2.1, 1.9))), FUR.base);
      head(p, pose, pose.head);
    }
    function sleeping(p, pose) {
      p.part(ell(44, 38, 3.4, 3.4), FUR.white);
      p.part(any(ell(32, 33, 12.6, 8.4), ell(25, 32, 8, 7.6)), FUR.base);
      p.detail(ell(31, 29.6, 9, 4.6), FUR.white);
      p.part(any(seg(40, 28, 41, 20.4, 2.4), ell(40.6, 18.4, 2.6, 4)), FUR.base);
      p.detail(any(ell(40.6, 19.6, 1.3, 1.5), ell(39.4, 16.4, 0.7, 0.7), ell(41.8, 16.4, 0.7, 0.7)), FUR.ear);
      p.part(any(seg(35, 28, 34, 22.6, 2.2), ell(33.6, 20.6, 2.4, 3.6)), FUR.base);
      p.detail(ell(33.6, 21.6, 1.2, 1.4), FUR.ear);
      p.part(any(seg(25, 28, 28, 24.6, 2)), FUR.base);
      head(p, { ...pose, eyes: pose.awake ? "happy" : "shut", mouth: "smile", ears: "flat" }, { x: 15.8, y: 32, turn: Math.PI * 0.87 });
    }
    module2.exports = { outline: "#7a5560", head, sitting, sleeping };
  }
});

// src/turtle.js
var require_turtle = __commonJS({
  "src/turtle.js"(exports2, module2) {
    var { ell, seg, any, mirror, placed, eyes } = require_shapes();
    var DARK = "#16301f";
    var SKIN = { base: "#7cc46a", light: "#a9e08a", spot: "#57a04e", shell: "#a8683a", plate: "#c98a4e", rim: "#e0b070", belly: "#f7e3a4", line: "#dcb968", blush: "#f59a8a" };
    function head(p, pose, place) {
      const { part, detail } = placed(p, place);
      part(any(ell(24, 18.4, 11, 9.6), ell(24, 22.6, 11.6, 6)), SKIN.base);
      detail(ell(24, 11.6, 6, 2), SKIN.light);
      detail(any(ell(20.4, 11.6, 1.3, 0.9), ell(28, 12.4, 1.1, 0.8), ell(24.6, 10.2, 1, 0.7)), SKIN.spot);
      detail(ell(24, 25.6, 7.4, 3), SKIN.light);
      detail(mirror(ell(15, 23, 1.9, 1.2)), SKIN.blush);
      eyes(detail, pose.eyes, { x: 17.8, y: 18.6, iris: "#ffffff", dark: DARK, line: DARK, lid: SKIN.base });
      detail(mirror(ell(23, 21.6, 0.45, 0.45)), DARK);
      if (pose.mouth === "open") {
        detail(ell(24, 25, 2.8, 2), DARK);
        detail(ell(24, 26, 1.7, 1), "#f0788a");
      } else if (pose.mouth === "frown") detail(mirror(any(seg(24, 24.4, 22, 24.8, 0.5), seg(22, 24.8, 20.6, 26, 0.5))), DARK);
      else detail(mirror(any(seg(24, 25.4, 21.6, 25, 0.5), seg(21.6, 25, 19.8, 23.6, 0.5))), DARK);
    }
    function sitting(p, pose) {
      p.part(seg(36, 43, 41 + (pose.tail || 0) * 0.5, 44.4, 1.3), SKIN.base);
      p.part((u, v) => v <= 45 && ell(24, 35, 15.4, 12.4)(u, v), SKIN.rim);
      p.detail(ell(24, 34.4, 13.2, 10.6), SKIN.shell);
      p.detail(mirror(any(ell(12.8, 31.6, 2.1, 2.6), ell(12.4, 37.8, 2, 2.4))), SKIN.plate);
      const lift = pose.step || 0;
      for (const [x, up] of [[17.6, lift === 1 ? 2 : 0], [30.4, lift === 2 ? 2 : 0]]) {
        p.part(any(seg(x, 40, x, 43 - up, 3), ell(x, 44 - up, 4, 2)), SKIN.base);
        p.detail(any(ell(x - 2, 45 - up, 0.6, 0.6), ell(x, 45.3 - up, 0.6, 0.6), ell(x + 2, 45 - up, 0.6, 0.6)), SKIN.light);
      }
      p.part(ell(24, 36, 8.6, 8), SKIN.belly);
      p.detail(any(seg(24, 28, 24, 45, 0.45), seg(15, 34.4, 33, 34.4, 0.45), seg(15, 39, 33, 39, 0.45)), SKIN.line);
      p.part(mirror(any(seg(15.6, 31.4, 12, 36.6, 2.3), ell(11.6, 37.4, 2.4, 2.2))), SKIN.base);
      p.detail(mirror(ell(13.4, 34, 0.9, 0.9)), SKIN.spot);
      const tuck = pose.ears === "flat" ? 3.5 : 0;
      head(p, pose, tuck ? { x: 24, y: 19 + tuck, turn: 0 } : pose.head);
    }
    function sleeping(p, pose) {
      p.part(any(seg(43, 33, 46, 31.6, 1.2)), SKIN.base);
      p.part(any(ell(31.6, 34.4, 13.6, 9.8)), SKIN.shell);
      p.detail(any(ell(25, 41.6, 3, 1.9), ell(33, 42.6, 3, 1.6), ell(40, 39.6, 2.4, 2)), SKIN.plate);
      p.detail((u, v) => v < 33 && v > 30.6, SKIN.rim);
      for (const [x1, y1, x2, y2] of [[39, 27, 42, 20], [25, 27, 26, 19.6]]) {
        p.part(any(seg(x1, y1, x2, y2, 2.5), ell(x2, y2 - 0.6, 2.8, 2.4)), SKIN.base);
        p.detail(any(ell(x2 - 1.4, y2 - 2, 0.6, 0.6), ell(x2 + 0.6, y2 - 2.2, 0.6, 0.6)), SKIN.light);
      }
      p.part(ell(32, 28.6, 10.4, 4.4), SKIN.belly);
      p.detail(any(seg(32, 24, 32, 33, 0.45), seg(22, 28.6, 42, 28.6, 0.45)), SKIN.line);
      head(p, { ...pose, eyes: pose.awake ? "happy" : "shut", mouth: "smile" }, { x: 14.6, y: 32, turn: Math.PI * 0.87 });
    }
    module2.exports = { outline: "#2c5a38", head, sitting, sleeping };
  }
});

// src/draw-pet.js
var require_draw_pet = __commonJS({
  "src/draw-pet.js"(exports2, module2) {
    var { ell, any, mirror, painter, placed } = require_shapes();
    var LOOKS = { cat: require_simba(), dog: require_cleo(), bunny: require_bunny(), turtle: require_turtle() };
    function headphones(p, place) {
      const { part, detail } = placed(p, place);
      part((u, v) => v < 19 && ell(24, 20, 14.6, 13.6)(u, v) && !ell(24, 20, 12.6, 11.4)(u, v), "#f2f0fa");
      part(mirror(ell(10.6, 20.4, 3, 4.4)), "#a77bff");
      detail(mirror(ell(10, 19.2, 1.1, 1.8)), "#d3bcff");
    }
    function drawPet(id, c, x, y, k, cell, pose) {
      const look = LOOKS[id];
      const stretch = 1 - (pose.squash || 0) * 0.035;
      const p = painter(c, x, y, k, cell, look.outline, (u, v) => [u - (pose.lean || 0) * (46 - v) / 32, 46 + (v - 46) / stretch]);
      if (pose.sleeping) look.sleeping(p, pose);
      else look.sitting(p, pose);
      if (pose.headphones && !pose.sleeping) headphones(p, pose.head);
      if (pose.dirty) p.detail(any(ell(15, 40, 1.4, 0.9), ell(31, 35, 1.3, 0.8), ell(29, 13, 1.2, 0.8), ell(27, 42, 1.2, 0.8)), "#6b4a35", true);
    }
    function drawPeek(id, c, side, out2, pose) {
      const left = side === "left";
      const k = 2.6;
      const centre = left ? -44 + out2 * 66 : 204 - out2 * 66;
      const p = painter(c, Math.round(centre - 24 * k), Math.round(80 - 24 * k), k, 2, LOOKS[id].outline, (u, v) => [u, v]);
      LOOKS[id].head(p, pose, { x: 24, y: 24, turn: left ? 1.05 : -1.05 });
    }
    module2.exports = { drawPet, drawPeek };
  }
});

// src/pets.js
var require_pets = __commonJS({
  "src/pets.js"(exports2, module2) {
    var { newPet, advance: advance2, restUntil } = require_pet();
    var PETS2 = [{ id: "cat", name: "Simba" }, { id: "dog", name: "Cleo" }, { id: "bunny", name: "Charlie" }, { id: "turtle", name: "Fred" }];
    var isPet = (saved2) => {
      const { food, updated, xp = 0 } = saved2 || {};
      return [food, updated, xp].every(Number.isFinite);
    };
    function openSave(data) {
      if (isPet(data)) return { current: "cat", pets: { cat: data } };
      const pets2 = data && data.pets;
      if (!pets2 || typeof pets2 !== "object" || !Object.keys(pets2).length || !Object.values(pets2).every(isPet) || !isPet(pets2[data.current])) return null;
      return { current: data.current, pets: pets2, ...Array.isArray(data.out) && { out: data.out }, ...data.dance === false && { dance: false } };
    }
    var isKnown2 = (id) => PETS2.some((pet2) => pet2.id === id);
    var onShow = ({ current: current2, out: out2 = [current2] }) => out2.filter(isKnown2);
    var wake2 = (pet2, now) => restUntil({ ...newPet(now), ...pet2 }, now);
    function moveIn2(home2, now) {
      const pets2 = { ...home2?.pets };
      const out2 = home2 ? onShow(home2).filter((id) => pets2[id]) : [];
      for (const id of out2) pets2[id] = advance2({ ...newPet(now), ...pets2[id] }, now);
      const current2 = isKnown2(home2?.current) ? home2.current : PETS2[0].id;
      if (!out2.includes(current2)) pets2[current2] = wake2(pets2[current2], now);
      return { current: current2, pets: pets2 };
    }
    function switchTo2(home2, id, now) {
      const pets2 = { ...home2.pets };
      for (const shown of onShow(home2)) pets2[shown] = advance2(pets2[shown], now);
      return { current: id, pets: { ...pets2, [id]: wake2(pets2[id], now) } };
    }
    function onlyPet2(home2, id, now) {
      const pet2 = moveIn2(home2, now).pets[id];
      return { current: id, pets: { [id]: onShow(home2).includes(id) ? pet2 : wake2(pet2, now) } };
    }
    var nextPet2 = (current2, list = PETS2) => list[(list.findIndex(({ id }) => id === current2) + 1) % list.length].id;
    var firstFree2 = (taken) => (PETS2.find(({ id }) => !taken.includes(id)) || PETS2[0]).id;
    var nameOf = (id) => PETS2.find((pet2) => pet2.id === id)?.name || id;
    module2.exports = { PETS: PETS2, isKnown: isKnown2, openSave, wake: wake2, moveIn: moveIn2, onlyPet: onlyPet2, switchTo: switchTo2, nextPet: nextPet2, firstFree: firstFree2, nameOf };
  }
});

// src/roam.js
var require_roam = __commonJS({
  "src/roam.js"(exports2, module2) {
    var BIG = { x: 0, y: 4, k: 160 / 48 };
    var SMALL = 1.5;
    var COLUMNS = [-12, 44, 90];
    var ROWS = [2, 50, 89];
    var SIT = 48;
    var GROW = 6;
    var WALK = 12;
    var REST = 20;
    var LEGS = 6;
    var LEAVE = 10;
    var PEEK = 33;
    var ROUND = SIT + GROW + LEGS * (WALK + REST) + LEAVE + PEEK * 2 + LEAVE + GROW;
    var mix = (a, b, t) => a + (b - a) * t;
    var spot = ([column, row]) => ({ x: COLUMNS[column], y: ROWS[row], k: SMALL });
    var between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), k: mix(a.k, b.k, t) });
    function route(round) {
      let seed = round * 7919 + 17;
      const random = (n) => {
        seed = seed * 48271 % 2147483647;
        return seed % n;
      };
      const stops = [[1, 1]];
      while (stops.length < LEGS) {
        const next = [random(3), random(3)];
        const last = stops[stops.length - 1];
        if (next[0] !== last[0] || next[1] !== last[1]) stops.push(next);
      }
      return [...stops, [0, 1]];
    }
    function roamAt(step2) {
      const round = Math.floor(step2 / ROUND);
      let t = step2 % ROUND;
      if (t < SIT) return { view: "sit", ...BIG };
      t -= SIT;
      const middle = spot([1, 1]);
      if (t < GROW) return { view: "grow", ...between(BIG, middle, (t + 1) / GROW) };
      t -= GROW;
      if (t < LEGS * (WALK + REST)) {
        const stops = route(round);
        const leg = Math.floor(t / (WALK + REST));
        const into = t % (WALK + REST);
        const [from, to] = [spot(stops[leg]), spot(stops[leg + 1])];
        return into < WALK ? { view: "walk", moving: true, ...between(from, to, (into + 1) / WALK) } : { view: "walk", ...to };
      }
      t -= LEGS * (WALK + REST);
      if (t < LEAVE) return { view: "leave", moving: true, ...between(spot([0, 1]), { x: -76, y: ROWS[1], k: SMALL }, (t + 1) / LEAVE) };
      t -= LEAVE;
      if (t < PEEK * 2) {
        const into = t % PEEK;
        const out2 = into < 8 ? 0 : into < 13 ? (into - 7) / 5 : into < 29 ? 1 : (PEEK - into - 1) / 4;
        return { view: "peek", side: t < PEEK ? "left" : "right", out: out2 };
      }
      t -= PEEK * 2;
      if (t < LEAVE) return { view: "leave", moving: true, ...between({ x: 164, y: ROWS[1], k: SMALL }, middle, (t + 1) / LEAVE) };
      t -= LEAVE;
      return { view: "grow", ...between(middle, BIG, (t + 1) / GROW) };
    }
    module2.exports = { roamAt, ROUND };
  }
});

// src/dance.js
var require_dance = __commonJS({
  "src/dance.js"(exports2, module2) {
    var ROUND = 16;
    function danceMove(beat2, sad) {
      const side = Math.sin(beat2 * Math.PI);
      const dip = Math.abs(Math.cos(beat2 * Math.PI));
      const at = beat2 % ROUND;
      if (sad) return { headphones: true, lean: side * 1.6, squash: dip * 0.6 };
      const move2 = { headphones: true, eyes: "happy", mouth: "smile", tail: Math.round(side + 1) };
      if (at < 8) return { ...move2, lean: side * 3.4, squash: dip * 1.6, step: Math.abs(side) < 0.5 ? 0 : side > 0 ? 1 : 2, head: { x: 24, y: 19, turn: side * 0.1 } };
      if (at < 12) return { ...move2, mouth: "open", up: Math.round((1 - dip) * 3), squash: dip > 0.8 ? 1.8 : 0, tail: Math.floor(beat2 * 2) % 2 * 2 };
      return { ...move2, head: { x: 24 + side * 1.4, y: 19 + dip * 0.8, turn: side * 0.24 }, squash: dip * 0.8 };
    }
    function danceTempo(bpm) {
      let tempo = Number(bpm);
      if (!Number.isFinite(tempo) || tempo < 30 || tempo > 400) return 100;
      while (tempo > 140) tempo /= 2;
      while (tempo < 70) tempo *= 2;
      return tempo;
    }
    module2.exports = { danceMove, danceTempo };
  }
});

// src/game.js
var require_game = __commonJS({
  "src/game.js"(exports2, module2) {
    var HEIGHT = 104;
    var CATCH_FROM = 58;
    var CATCH_TO = 84;
    var LIVES = 3;
    var MISSES_COUNT_FROM = 30;
    var MISSES = 3;
    var FIRE_FROM = 100;
    var LEVELS = [
      [0, [27, 1.7, 0.15]],
      [10, [37, 1.35, 0.22]],
      [30, [56, 1, 0.3]],
      [59, [76, 0.78, 0.34]],
      [60, [96, 0.64, 0.36]],
      [100, [110, 0.57, 0.4]],
      [150, [142, 0.44, 0.45]],
      [220, [172, 0.35, 0.5]]
    ];
    function difficulty(score) {
      const next = LEVELS.findIndex(([from2]) => from2 > score);
      if (next < 0) return LEVELS[LEVELS.length - 1][1];
      const [[from, low], [to, high]] = [LEVELS[next - 1], LEVELS[next]];
      return low.map((n, i) => n + (high[i] - n) * (score - from) / (to - from));
    }
    var newGame2 = () => ({ lane: 1, score: 0, lives: LIVES, missed: 0, items: [], untilNext: 0.4, over: false, mood: null, moodLeft: 0 });
    var onFire = (game2) => game2.score >= FIRE_FROM;
    var missesCount = (game2) => game2.score >= MISSES_COUNT_FROM;
    var move2 = (game2, by) => game2.over ? game2 : { ...game2, lane: Math.max(0, Math.min(2, game2.lane + by)) };
    function step2(game2, seconds, random = Math.random) {
      if (game2.over) return game2;
      const next = { ...game2, untilNext: game2.untilNext - seconds, moodLeft: Math.max(0, game2.moodLeft - seconds) };
      if (!next.moodLeft) next.mood = null;
      const feel = (mood2) => {
        next.mood = mood2;
        next.moodLeft = 0.6;
      };
      next.items = [];
      const [speed] = difficulty(game2.score);
      for (const item of game2.items) {
        const y = item.y + speed * seconds;
        if (item.lane === next.lane && y >= CATCH_FROM && item.y <= CATCH_TO) {
          if (item.kind === "water") {
            next.lives--;
            feel("wet");
          } else {
            next.score++;
            next.missed = 0;
            feel("yum");
          }
        } else if (y < HEIGHT) next.items.push({ ...item, y });
        else if (item.kind !== "water" && missesCount(next) && ++next.missed >= MISSES) {
          next.missed = 0;
          next.lives--;
          feel("missed");
        }
      }
      if (next.untilNext <= 0) {
        const [, gap, water] = difficulty(next.score);
        next.items.push({ lane: Math.floor(random() * 3), y: -16, kind: random() < water ? "water" : "fish" });
        next.untilNext = gap;
      }
      if (next.lives <= 0) {
        next.lives = 0;
        next.over = true;
      }
      return next;
    }
    module2.exports = { newGame: newGame2, step: step2, move: move2, difficulty, onFire, missesCount, LIVES, MISSES };
  }
});

// src/draw.js
var require_draw = __commonJS({
  "src/draw.js"(exports2, module2) {
    var { Canvas: Canvas2 } = require_canvas();
    var { drawPet, drawPeek } = require_draw_pet();
    var { nameOf } = require_pets();
    var { roamAt } = require_roam();
    var { danceMove } = require_dance();
    var { onFire, missesCount, MISSES } = require_game();
    var { levelInfo: levelInfo2, xpToday, fullDay, DAILY_XP } = require_pet();
    var TILE2 = 48;
    var GAP = 8;
    var SCENE = TILE2 * 3 + GAP * 2;
    var INK = "#2b2140";
    var HEART = [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."];
    var PAL = { r: "#ff5d7a", R: "#c93a5a", w: "#ffffff", y: "#ffd35c", o: "#f08a3c", O: "#c96a24", b: "#8a5a3a", B: "#5f3b28", c: "#7fdcff", C: "#3d9fd6", g: "#7ed56f", G: "#3f9a4c", p: "#c9a6ff", k: INK, n: "#ecd3a4", N: "#b8935a", s: "#f6c9a0", S: "#d99a70", e: "#d8dbe8" };
    var FONT = {
      A: "757755",
      D: "655556",
      E: "746447",
      F: "746444",
      H: "557555",
      K: "556655",
      L: "444447",
      O: "755557",
      P: "755744",
      R: "755655",
      S: "743117",
      T: "722222",
      W: "555577",
      Y: "557222",
      Z: "712447",
      U: "555557",
      X: "552255",
      "/": "112244",
      V: "555552",
      I: "722227",
      G: "744557",
      Q: "755573",
      B: "656556",
      C: "744447",
      0: "755557",
      1: "262227",
      2: "717447",
      3: "713117",
      4: "555711",
      5: "747117",
      6: "747557",
      7: "711222",
      8: "757557",
      9: "757117"
    };
    var WIDE = { N: [4, [9, 13, 13, 11, 11, 9]], M: [5, [17, 27, 21, 21, 17, 17]] };
    var textWidth = (str) => [...str].reduce((w, ch) => w + (WIDE[ch] ? WIDE[ch][0] : 3) + 1, -1);
    function text(c, str, cx, y, color, s = 1) {
      let x = Math.round(cx - textWidth(str) * s / 2);
      for (const ch of str) {
        if (WIDE[ch]) {
          const [w, rows] = WIDE[ch];
          rows.forEach((n, j) => {
            for (let i = 0; i < w; i++) if (n & 1 << w - 1 - i) c.rect(x + i * s, y + j * s, s, s, color);
          });
          x += (w + 1) * s;
          continue;
        }
        [...FONT[ch] || ""].forEach((n, j) => {
          for (let i = 0; i < 3; i++) if (n & 4 >> i) c.rect(x + i * s, y + j * s, s, s, color);
        });
        x += 4 * s;
      }
    }
    var ICONS = {
      feed: { bg: "#3a2a4d", label: "FEED", art: ["....g.......", "...gGrr.rr..", "..rrrrrrrrr.", ".rrwrrrrrrrR", ".rwrrrrrrrrR", ".rrrrrrrrrrR", ".rrrrrrrrrrR", "..rrrrrrrrR.", "..rrrrrrrRR.", "...rrRRrRR.."] },
      treat: { bg: "#40304a", label: "TREAT", art: ["...ssssss...", "..ssssssss..", ".sssbsssssS.", ".sssssssbsS.", "sssssssssssS", "ssbssssssssS", ".sssssbsssS.", ".sssssssssS.", "..ssbsssSS..", "...SSSSSS..."] },
      game: { bg: "#2c2a55", label: "GAME", art: ["............", "..eeeeeeee..", ".eeeeeeeeee.", "eekeeeeeeree", "ekkkeeeeyege", "eekeeeeeecee", "eeeeeeeeeeee", "eeee....eeee", "eee......eee", ".e........e."] },
      talk: { bg: "#3d3a26", label: "TALK", art: [".wwwwwwwwww.", "wwwwwwwwwwww", "wwkwwkkwwkww", "wwkwwkkwwkww", "wwwwwwwwwwww", "wwwwwwwwwwww", ".wwwwwwwwww.", "...www......", "..ww........", ".w.........."] },
      wash: { bg: "#1f4254", label: "WASH", art: [".......cc...", "..cc..cwcc..", ".cwcc.cccc..", ".cccc..cc...", "..cc........", ".....cccc...", "....cwwccc..", "....cwcccC..", "....cccccC..", ".....cccC..."] },
      nap: { bg: "#252a56", label: "NAP", art: ["....yyy.....", "..yyy.......", ".yyy....www.", ".yyy......w.", "yyyy.....w..", "yyyy....www.", ".yyyy.......", ".yyyyy...yy.", "..yyyyyyyy..", "....yyyyy..."] }
    };
    var CATNIP = [".....gg.....", "....gggg....", ".gg.gGgg.gg.", "ggggggGgggGg", "gGggggGggGgg", ".gGgggGgGgg.", "..ggGgGGgg..", ".....GG.....", ".....GG.....", "....GG......"];
    var BONE = ["............", ".nn......nn.", "nnnn....nnnn", "nnnnnnnnnnnn", ".nnnnnnnnnn.", ".nnnnnnnnnN.", "nnnnnnnnnnnN", "nnnN....nnnN", ".nN......nN.", "............"];
    var CARROT = ["........g.g.", ".......gggg.", "........gGg.", ".....ooogg..", "....ooooo...", "...ooOooo...", "..oooooo....", "..ooOoo.....", ".oooo.......", "oo.........."];
    var BERRY = ["...g.gg.g...", "....gggg....", "..rrgGGgrr..", ".rrrrggrrrr.", ".ryrrrryrrR.", ".rrrryrrrrR.", "..rrrrrryR..", "..rryrrrR...", "...rrrrR....", "....rRR....."];
    var FISH = ["c....ccccc..", "cc.ccwccccc.", "cccccccccckc", ".CCccccccccc", "CC.CCccccCC.", "C....CCCC..."];
    var FISH_PAL = { c: "#8fb7ff", C: "#5b86dd", w: "#e4eeff", k: INK };
    var THEMES = {
      cat: { word: "MEOW", wild: { label: "CATNIP", bg: "#1f4030", art: CATNIP, crumbs: ["g", "G"] }, food: { art: FISH, pal: FISH_PAL, y: 0 } },
      dog: { word: "WOOF", wild: { label: "BONE", bg: "#3b3048", art: BONE, crumbs: ["n", "N"] }, food: { art: BONE, pal: PAL, y: -4 } },
      bunny: { word: "SQUEAK", wild: { label: "CARROT", bg: "#27443a", art: CARROT, crumbs: ["o", "O"] }, food: { art: CARROT, pal: PAL, y: -4 } },
      turtle: { word: "BLUB", wild: { label: "BERRY", bg: "#4a2a3c", art: BERRY, crumbs: ["r", "R"] }, food: { art: BERRY, pal: PAL, y: -4 } }
    };
    var ROLES2 = ["feed", "treat", "catnip", "wash", "pal", "game", "nap", "stats", "talk"];
    function poseFor(state, frame2) {
      const { mood: mood2, reaction: reaction2, dirty } = state;
      const flip = frame2 % 2;
      const pose = { eyes: frame2 % 24 === 7 ? "shut" : "open", mouth: "smile", squash: frame2 % 8 < 4 ? 0 : 1, tail: [0, 1, 2, 1][Math.floor(frame2 / 3) % 4], dirty };
      if (mood2 === "sad") Object.assign(pose, { eyes: "sad", mouth: "frown", ears: "flat", tail: 0 });
      if (mood2 === "asleep") pose.sleeping = true;
      else if (state.dance !== void 0) Object.assign(pose, danceMove(state.dance, mood2 === "sad"));
      const reactions = {
        feed: { eyes: "happy", mouth: flip ? "open" : "smile" },
        treat: { eyes: "happy", mouth: flip ? "open" : "smile" },
        pet: { eyes: "happy", mouth: "smile", squash: 1 },
        talk: { eyes: "open", mouth: flip ? "open" : "smile" },
        wash: { eyes: "happy", mouth: "smile", ears: "flat" },
        wake: { eyes: "wide", mouth: "smile" },
        full: { eyes: "shut", mouth: "frown", squash: 2 },
        tired: { eyes: "shut", mouth: "frown" },
        hello: { eyes: "happy", mouth: "open", squash: flip }
      };
      if (reaction2 === "levelup") Object.assign(pose, { eyes: "happy", mouth: "open", squash: flip });
      return Object.assign(pose, reactions[reaction2]);
    }
    var PERKS = { sparkles: 2, butterfly: 4, pawPrints: 6, glow: 8, friend: 10 };
    var PAW = [".pp.pp.", "p.....p", "p.ppp.p", ".ppppp.", ".ppppp."];
    var CONFETTI = ["#ff5d6c", "#ffa04d", "#ffe05c", "#6fdc7a", "#5cb8ff", "#a77bff"];
    var SPARK = ["..y..", "..y..", "yywyy", "..y..", "..y.."];
    var WINGS = [["pp...pp", "pppkppp", ".ppkpp.", "pp.k.pp"], ["..p.p..", "..pkp..", "..pkp..", "..pkp.."]];
    function drawPerks(c, x, y, k, s, state, frame2) {
      const at = (u, v) => [Math.round(x + u * k), Math.round(y + v * k)];
      const excited = ["pet", "hello", "levelup"].includes(state.reaction);
      if (state.level >= PERKS.sparkles && (excited || state.roaming)) {
        [[3, 6], [40, 3], [1, 30], [42, 22]].forEach(([u, v], i) => {
          if ((frame2 + i * 3) % 12 < (excited ? 7 : 2)) c.art(SPARK, ...at(u, v), PAL, Math.max(1, s - 1));
        });
      }
      if (state.level >= PERKS.butterfly && state.mood !== "asleep") {
        const t = frame2 / 9;
        c.art(WINGS[frame2 % 2], ...at(20 + Math.cos(t) * 18, 5 + Math.sin(t * 2) * 4), { p: "#7fd0ff", k: "#e8f6ff" }, Math.max(1, s - 1));
      }
    }
    function drawFriend(c, x, y, k, cell, state, frame2) {
      const pose = poseFor({ ...state, dirty: false, ...state.dance !== void 0 && { dance: state.dance + 1 } }, frame2 + 5);
      const hop = pose.headphones ? (pose.up || 0) * cell : frame2 % 16 < 2 && !pose.sleeping ? cell : 0;
      drawPet(state.id, c, x, y - hop, k, cell, pose);
    }
    function drawConfetti(c, frame2) {
      const size = c.w > TILE2 ? 4 : 2;
      for (let i = 0; i < 12 * (size - 1); i++) c.rect((i * 37 + frame2 % 2 * 2) % c.w, (i * 53 + frame2 * (2 + i % 3) * size) % c.h, size, i % 2 ? size : size + 1, CONFETTI[i % 6]);
    }
    var NOTES = [[".xx.", ".x.x", ".x..", "xx..", "xx.."], [".xxxx", ".x..x", ".x..x", "xx.xx", "xx.xx"]];
    function drawNotes(c, at, s, beat2) {
      for (let i = 0; i < 3; i++) {
        const n = Math.floor(beat2) - i;
        const age = beat2 - n;
        if (n < 0 || age > 2.6) continue;
        c.art(NOTES[n % 2], ...at((n % 2 ? 41 : 1) + Math.sin(age * 3), 17 - age * 6.4), { x: CONFETTI[n * 5 % 6] }, s);
      }
    }
    function drawExtras(c, x, y, k, s, state, frame2) {
      const up = frame2 % 4;
      const at = (u, v) => [Math.round(x + u * k), Math.round(y + v * k)];
      const art = (rows, u, v) => c.art(rows, ...at(u, v), PAL, s);
      const zed = (u, v, size) => c.art(["www", "..w", ".w.", "w..", "www"], ...at(u, v), PAL, size);
      if (state.mood === "asleep") {
        zed(22, 14 - (up > 1 ? 1 : 0), s);
        if (up > 0) zed(27, 7 - (up > 1 ? 1 : 0), s);
        if (up > 1) zed(33, 1, s);
      }
      if (state.dance !== void 0 && state.mood !== "asleep" && !state.reaction) drawNotes(c, at, s, state.dance);
      switch (state.reaction) {
        case "pet":
        case "hello":
          art(HEART, 41, 10 - up * 2);
          if (up > 1) art(HEART, 2, 12 - up * 2);
          break;
        case "feed":
        case "treat":
          art(ICONS[state.reaction].art.slice(up * 2), 18, 28 + up * 1.5);
          break;
        case "wash":
          for (const [u, v] of [[8, 22], [38, 16], [12, 40], [33, 40], [24, 9]]) c.disc(...at(u, v - up), 2 * s, (u + up) % 2 ? PAL.c : PAL.w);
          break;
        default:
      }
    }
    function drawStats(c, pet2) {
      const bars = [["food", "#ff7a7a"], ["fun", "#ffd35c"], ["energy", "#7ed56f"], ["clean", "#7fdcff"]];
      bars.forEach(([need, color], i) => {
        const y = 6 + i * 7;
        c.rect(4, y, 40, 5, "#0d0f1a");
        c.rect(5, y + 1, Math.max(1, Math.round(pet2[need] * 0.38)), 3, color);
      });
    }
    function drawTile2(role, state, frame2) {
      if (role === "pal") {
        const c2 = new Canvas2(TILE2, TILE2);
        const pose = poseFor(state, frame2);
        const hop = pose.up || (state.reaction === "hello" && frame2 % 2 ? 2 : 0);
        drawPet(state.id, c2, 0, 1 - hop, 1, 1, pose);
        if (state.level >= PERKS.glow) c2.glow(frame2 % 8 < 4 ? "#ffd76a" : "#fff0b0", 1);
        if (state.level >= PERKS.friend) drawFriend(c2, state.mood === "asleep" ? 27 : 0, 27, 0.44, 1, state, frame2);
        drawExtras(c2, 0, 1 - hop, 1, 1, state, frame2);
        drawPerks(c2, 0, 1 - hop, 1, 1, state, frame2);
        if (state.reaction === "levelup") {
          drawConfetti(c2, frame2);
          c2.rect(6, 0, 36, 9, "#1b1530");
          text(c2, `LV ${state.level}`, 24, 2, PAL.y);
        }
        return c2;
      }
      if (role === "stats") {
        const c2 = new Canvas2(TILE2, TILE2, "#23263a");
        drawStats(c2, state.pet);
        const { level, progress } = levelInfo2(state.pet.xp);
        text(c2, `LV ${level}`, 24, 36, PAL.y);
        if (fullDay(state.pet)) c2.art(SPARK, 39, 36, PAL);
        c2.rect(4, 44, 40, 2, "#0d0f1a");
        c2.rect(4, 44, Math.round(progress * 40), 2, PAL.y);
        return c2;
      }
      if (role === "catnip" && state.catnipWait) {
        const c2 = new Canvas2(TILE2, TILE2, "#1d2622");
        const grey = Object.fromEntries([..."gGnNoOrRy"].map((ch) => [ch, ch === ch.toLowerCase() ? "#4a5a50" : "#36443c"]));
        c2.art(THEMES[state.id].wild.art, 6, 2, grey, 3);
        text(c2, `${state.catnipWait} MIN`, 24, 38, "#9fb0a6");
        return c2;
      }
      if (role === "talk" && state.reaction === "talk") return drawBubble(state.want, frame2, state.id);
      const icon = role === "catnip" ? THEMES[state.id].wild : ICONS[role];
      const c = new Canvas2(TILE2, TILE2, icon.bg);
      if (state.want === role && frame2 % 2) {
        c.rect(0, 0, TILE2, TILE2, PAL.y);
        c.rect(3, 3, TILE2 - 6, TILE2 - 6, icon.bg);
      }
      const pressed = state.reaction === role ? 1 : 0;
      c.art(icon.art, 6, 2 + pressed * 2, PAL, 3);
      text(c, role === "nap" && state.mood === "asleep" ? "WAKE" : icon.label, 24, 38, "#ffffff");
      return c;
    }
    function drawScene2(state, frame2, step2 = 0) {
      const c = new Canvas2(SCENE, SCENE);
      const pose = poseFor(state, frame2);
      const party = state.reaction === "levelup";
      const asleep = state.mood === "asleep" && !party;
      const at = asleep ? { view: "sleep", x: 33, y: 2, k: 2.7 } : roamAt(party ? 0 : step2);
      if (party) drawConfetti(c, frame2);
      if (at.view === "peek") {
        if (at.out > 0) drawPeek(state.id, c, at.side, at.out, { ...pose, eyes: pose.eyes === "shut" ? "shut" : "huge" });
        return c;
      }
      const small = at.k < 2;
      const cell = small ? 1 : 2;
      const hop = at.moving ? step2 % 2 * 3 : at.view === "sit" ? Math.round((pose.up || 0) * at.k) : 0;
      const [x, y] = [Math.round(at.x), Math.round(at.y) - hop];
      if (at.moving) {
        Object.assign(pose, { step: 1 + step2 % 2, squash: 0, lean: 0, head: void 0 });
        if (state.level >= PERKS.pawPrints) for (let i = 3; i <= 12; i += 3) {
          const was = roamAt(Math.max(0, step2 - i));
          if (was.moving) c.art(PAW, Math.round(was.x + 21 * was.k) + i % 2 * 8, Math.round(was.y + 42 * was.k), { p: i < 6 ? "#ffc9c0" : i < 10 ? "#c98a90" : "#7d5668" }, 2);
        }
      }
      drawPet(state.id, c, x, y, at.k, cell, pose);
      if (state.level >= PERKS.glow && !party) c.glow(frame2 % 8 < 4 ? "#ffd76a" : "#fff0b0", cell);
      if (state.level >= PERKS.friend) {
        if (asleep) drawFriend(c, 58, 100, 1.24, 2, state, frame2);
        else if (at.view === "sit") drawFriend(c, 0, 100, 1.24, 2, state, frame2);
        else if (small) drawFriend(c, x > 50 ? x - 22 : x + 66, y + 40, 0.65, 1, state, frame2);
      }
      drawExtras(c, x, y, at.k, small ? 1 : 3, state, frame2);
      drawPerks(c, x, y, at.k, small ? 2 : 3, state, frame2);
      if (party) {
        c.rect(1, 1, 46, 30, "#1b1530");
        text(c, "LEVEL", 24, 3, "#ffffff", 2);
        text(c, String(state.level), 24, 17, PAL.y, 2);
      }
      return c;
    }
    var DROP = ["...bb...", "...bb...", "..bbbb..", ".bbwbbb.", ".bwbbbB.", ".bbbbBB.", "..bBBB.."];
    var DROP_PAL = { b: "#45d0ff", B: "#1f8fd0", w: "#ffffff" };
    var LEFT = ["....yy......", "...yyy......", "..yyyy......", ".yyyyyyyyyyy", "yyyyyyyyyyyy", ".yyyyyyyyyyy", "..yyyy......", "...yyy......", "....yy......"];
    var QUIT = ["rr......rr", "rrr....rrr", ".rrr..rrr.", "..rrrrrr..", "...rrrr...", "..rrrrrr..", ".rrr..rrr.", "rrr....rrr", "rr......rr"];
    var AGAIN = ["...ggggg..g", "..gg...gggg", ".gg.....ggg", ".g.....gggg", ".g.........", ".g.......g.", ".gg.....gg.", "..gg...gg..", "...ggggg..."];
    var BOLT = ["...yy.", "..yy..", ".yyyy.", "...yy.", "..yy..", ".yy...", ".y...."];
    var UNLOCK_ART = { sparkles: [SPARK, PAL], butterfly: [WINGS[0], { p: "#7fd0ff", k: "#e8f6ff" }], pawPrints: [PAW, { p: "#ffc9c0" }], glow: [SPARK, { y: "#ffd76a", w: "#ffffff" }] };
    function drawStatsKey2(slot, pet2, id) {
      const c = new Canvas2(TILE2, TILE2, "#23263a");
      const bar = (value, color) => {
        c.rect(4, 36, 40, 8, "#0d0f1a");
        c.rect(5, 37, Math.round(value * 38), 6, color);
      };
      const need = [["FOOD", "food", "#ff7a7a", ICONS.feed.art, 13, 2, 2], ["FUN", "fun", "#ffd35c", HEART, 16, 4, 3], ["ENERGY", "energy", "#7ed56f", BOLT, 15, 3, 3], ["CLEAN", "clean", "#7fdcff", ICONS.wash.art, 13, 2, 2]][slot];
      if (need) {
        const [name, key, color, art, x, y, s] = need;
        c.art(art, x, y, PAL, s);
        text(c, name, 24, 27, "#ffffff");
        bar(pet2[key] / 100, color);
        return c;
      }
      const { level, progress } = levelInfo2(pet2.xp);
      if (slot === 4) {
        text(c, "LEVEL", 24, 4, "#ffffff");
        text(c, String(level), 24, 14, PAL.y, 3);
        bar(progress, PAL.y);
      }
      if (slot === 5) {
        text(c, "XP", 24, 4, "#ffffff");
        text(c, "TODAY", 24, 13, "#ffffff");
        text(c, `${xpToday(pet2)}/${DAILY_XP}`, 24, 23, PAL.y, 1);
        bar(xpToday(pet2) / DAILY_XP, PAL.y);
      }
      if (slot === 6) {
        const next = Object.entries(PERKS).find(([, at]) => at > level);
        text(c, "NEXT", 24, 4, "#ffffff");
        text(c, `LV ${next ? next[1] : level + 1}`, 24, 38, PAL.y);
        if (next && next[0] === "friend") drawPet(id, c, 12, 11, 0.5, 1, { eyes: "open", mouth: "smile" });
        else if (next) {
          const [art, colors] = UNLOCK_ART[next[0]];
          c.art(art, 24 - art[0].length * 3 / 2, 15, colors, 3);
        }
      }
      if (slot === 7) {
        text(c, "BEST", 24, 4, "#ffffff");
        const { art, pal, y } = THEMES[id].food;
        c.art(art, 12, 15 + y, pal, 2);
        text(c, String(pet2.best || 0), 24, 32, PAL.y, 2);
      }
      if (slot === 8) {
        c.art(LEFT, 6, 5, PAL, 3);
        text(c, "BACK", 24, 38, "#ffffff");
      }
      return c;
    }
    var ZOOM_STEPS2 = 60;
    function drawZoomies2(state, step2) {
      const c = new Canvas2(SCENE, SCENE);
      const pose = { eyes: "huge", mouth: "open", tail: step2 % 2 * 3, dirty: state.dirty };
      const [light, dark] = THEMES[state.id].wild.crumbs;
      const crumbs = { g: PAL[light], G: PAL[dark] };
      const leaves = () => {
        for (let i = 0; i < 7; i++) c.art([".g", "gG", "G."], (i * 53 + step2 * 3) % SCENE, (i * 37 + step2 * 5) % SCENE, crumbs, 2);
      };
      if (step2 < 10) {
        drawPet(state.id, c, step2 > 5 ? step2 % 2 * 4 - 2 : 0, 4, SCENE / 48, 2, { ...pose, mouth: "smile", squash: step2 > 5 ? step2 % 2 : 0 });
        leaves();
      } else if (step2 < 44) {
        const run = step2 - 10;
        const lap = Math.floor(run / 7);
        const right = lap % 2 === 0;
        const along = -40 + run % 7 * 34;
        const x = right ? along : SCENE - 48 - along;
        const y = [112, 56, 0, 56, 112][lap % 5] - run % 2 * 3;
        for (let i = 0; i < 4; i++) c.rect(right ? x - 34 - i % 2 * 8 : x + 50 + i % 2 * 8, y + 12 + i * 9, 30, 2, i % 2 ? "#ffffff" : "#ffc98a");
        drawPet(state.id, c, x, y, 1, 1, { ...pose, step: 1 + run % 2 });
      } else {
        drawPet(state.id, c, 33, 2, 2.7, 2, { sleeping: true, awake: true, squash: step2 % 8 < 4 ? 0 : 1 });
        c.art(HEART, 116, 34 - step2 % 6 * 3, PAL, 3);
        leaves();
      }
      return c;
    }
    function drawBubble(want, frame2, id) {
      const { word, food } = THEMES[id];
      const c = new Canvas2(TILE2, TILE2, "#3d3a26");
      c.rect(3, 2, 42, 32, "#ffffff");
      c.rect(2, 3, 44, 30, "#ffffff");
      c.rect(6, 34, 8, 2, "#ffffff");
      c.rect(4, 36, 6, 2, "#ffffff");
      c.rect(2, 38, 4, 2, "#ffffff");
      const bob = frame2 % 2;
      if (want === "love") c.art(HEART, 14, 7 + bob, PAL, 4);
      else if (want === "dream" || want === "feed") food.art === FISH ? c.art(FISH, 6, 9 + bob, FISH_PAL, 3) : c.art(food.art, 12, 7 + bob, food.pal, 2);
      else if (want === "nap") {
        c.rect(8, 5, 32, 26, ICONS.nap.bg);
        c.art(ICONS.nap.art, 12, 8 + bob, PAL, 2);
      } else c.art(ICONS[want].art, 12, 7 + bob, { ...PAL, e: "#8f94b8" }, 2);
      text(c, want === "dream" ? "ZZZ" : word, word.length > 4 ? 30 : 28, 39, "#ffffff");
      return c;
    }
    var FLAMES = [[3, 6, 9, 7, 11, 14, 10, 12, 8, 10, 6, 3], [4, 8, 6, 10, 13, 10, 13, 9, 11, 7, 7, 4], [2, 7, 10, 12, 9, 12, 15, 11, 7, 9, 5, 4]];
    function drawFlames(c, x, y, frame2) {
      FLAMES[frame2 % 3].forEach((height, i) => {
        const base = y + 14 - Math.abs(i - 5.5) * 0.7;
        for (const [part, color] of [[1, "#e8351f"], [0.72, "#ff7a24"], [0.42, "#ffc93d"]]) {
          const tall = Math.round(height * part) * 2;
          c.rect(x + i * 2, base - tall, 2, tall, color);
        }
      });
      for (const i of [0, 1]) c.rect(x + 4 + (frame2 * 7 + i * 11) % 18, y - 18 - (frame2 * 5 + i * 6) % 9, 2, 2, "#ff9b3d");
    }
    function drawGame2(game2, best, frame2, id) {
      const { food } = THEMES[id];
      const hot = onFire(game2);
      const c = new Canvas2(SCENE, TILE2 * 2 + GAP, hot ? "#2b1220" : "#151a38");
      const laneX = (lane) => lane * (TILE2 + GAP);
      for (let i = 0; i < 14; i++) {
        if (hot) c.rect((i * 47 + frame2 % 2) % SCENE, 103 - (i * 29 + frame2 * 5) % 104, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? "#b8482f" : "#e08a3a");
        else c.rect(i * 47 % SCENE, i * 29 % 100, 1, 1, "#4b5390");
      }
      for (const { lane, y, kind } of game2.items) {
        if (kind === "fish" && hot) drawFlames(c, laneX(lane) + 12, Math.round(y), Math.floor((y + 36) / 9) + lane);
        if (kind === "fish") c.art(food.art, laneX(lane) + 12, Math.round(y) + food.y, food.pal, 2);
        else c.art(DROP, laneX(lane) + 16, Math.round(y), DROP_PAL, 2);
      }
      const looks = { yum: { eyes: "happy", mouth: "open" }, wet: { eyes: "cross", mouth: "frown", ears: "flat" }, missed: { eyes: "sad", mouth: "frown" } };
      const pose = { eyes: "open", mouth: "smile", tail: Math.floor(frame2 / 3) % 3, ...looks[game2.over ? game2.score ? "yum" : "wet" : game2.mood] };
      drawPet(id, c, laneX(game2.over ? 1 : game2.lane), 57, 1, 1, pose);
      if (game2.over) {
        text(c, "SCORE", 80, 6, "#ffffff", 2);
        text(c, String(game2.score), 80, 24, PAL.y, 3);
        text(c, "BEST", 24, 6, "#aab2e8", 2);
        text(c, String(best), 24, 24, "#aab2e8", 3);
      } else {
        for (let i = 0; i < game2.lives; i++) c.art(HEART, 3 + i * 7, 3, PAL);
        if (missesCount(game2)) for (let i = 0; i < MISSES; i++) c.rect(4 + i * 7, 11, 3, 3, i < game2.missed ? "#ffb347" : hot ? "#5a3040" : "#363d70");
        const wide = String(game2.score).length * 8;
        c.rect(148 - wide / 2 - 2, 1, wide + 3, 16, hot ? "#2b1220" : "#151a38");
        text(c, String(game2.score), 148, 3, PAL.y, 2);
      }
      return c;
    }
    function drawControl2(name) {
      const c = new Canvas2(TILE2, TILE2, { left: "#24384f", right: "#24384f", quit: "#4a2333", again: "#23442f" }[name]);
      if (name === "quit") c.art(QUIT, 9, 5, PAL, 3);
      else if (name === "again") c.art(AGAIN, 8, 5, PAL, 3);
      else c.art(name === "left" ? LEFT : LEFT.map((row) => [...row].reverse().join("")), 6, 5, PAL, 3);
      text(c, name.toUpperCase(), 24, 38, "#ffffff");
      return c;
    }
    var sceneTile2 = (scene, index) => scene.crop(index % 3 * (TILE2 + GAP), Math.floor(index / 3) * (TILE2 + GAP), TILE2, TILE2);
    function drawSwitch2(id) {
      const c = new Canvas2(TILE2, TILE2, "#23443f");
      drawPet(id, c, 7, 1, 0.75, 1, { eyes: "open", mouth: "smile" });
      const arrow = ["..y", ".yy", "yyy", ".yy", "..y"];
      c.art(arrow, 1, 16, PAL);
      c.art(arrow.map((row) => [...row].reverse().join("")), 44, 16, PAL);
      text(c, nameOf(id).toUpperCase(), 24, 40, "#ffffff");
      return c;
    }
    module2.exports = { drawSwitch: drawSwitch2, ROLES: ROLES2, TILE: TILE2, ZOOM_STEPS: ZOOM_STEPS2, drawStatsKey: drawStatsKey2, drawZoomies: drawZoomies2, drawGame: drawGame2, drawControl: drawControl2, drawTile: drawTile2, drawScene: drawScene2, sceneTile: sceneTile2 };
  }
});

// src/layout.js
var require_layout = __commonJS({
  "src/layout.js"(exports2, module2) {
    function assignSlots2(tiles2) {
      if (tiles2.size === 1) return /* @__PURE__ */ new Map([[[...tiles2.keys()][0], 4]]);
      const placed = [...tiles2].filter(([, at]) => at && Number.isFinite(at.column) && Number.isFinite(at.row));
      if (!placed.length) return new Map([...tiles2.keys()].slice(0, 9).map((context, i) => [context, i]));
      const left = Math.min(...placed.map(([, at]) => at.column));
      const top = Math.max(...placed.map(([, at]) => at.row));
      return new Map(placed.filter(([, at]) => at.column - left < 3 && top - at.row < 3).map(([context, at]) => [context, (top - at.row) * 3 + (at.column - left)]));
    }
    module2.exports = { assignSlots: assignSlots2 };
  }
});

// src/save.js
var require_save = __commonJS({
  "src/save.js"(exports2, module2) {
    var fs = require("node:fs");
    var { openSave } = require_pets();
    var BACKUP_EVERY_MS = 60 * 6e4;
    var lastBackup = /* @__PURE__ */ new Map();
    function writeSafely2(file, text) {
      const temp = `${file}.tmp`;
      const handle = fs.openSync(temp, "w");
      try {
        fs.writeSync(handle, text);
        fs.fsyncSync(handle);
      } finally {
        fs.closeSync(handle);
      }
      fs.renameSync(temp, file);
    }
    function read(file) {
      try {
        return openSave(JSON.parse(fs.readFileSync(file, "utf8")));
      } catch {
        return null;
      }
    }
    function loadSave2(file) {
      const saved2 = read(file);
      if (saved2) return saved2;
      try {
        if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.damaged`);
      } catch {
      }
      return read(`${file}.bak`);
    }
    function keepCopy2(file, home2, now = Date.now()) {
      const copy = `${file.replace(/\.json$/, "")}-replaced-${now}.json`;
      writeSafely2(copy, JSON.stringify(home2));
      return copy;
    }
    function writeSave2(file, home2, now = Date.now(), backupNow = false) {
      const text = JSON.stringify(home2);
      try {
        writeSafely2(file, text);
      } catch {
      }
      if (!backupNow && now - (lastBackup.get(file) || 0) < BACKUP_EVERY_MS) return;
      try {
        writeSafely2(`${file}.bak`, text);
        lastBackup.set(file, now);
      } catch {
      }
    }
    module2.exports = { loadSave: loadSave2, writeSave: writeSave2, writeSafely: writeSafely2, keepCopy: keepCopy2 };
  }
});

// src/transfer.js
var require_transfer = __commonJS({
  "src/transfer.js"(exports2, module2) {
    var { execFile } = require("node:child_process");
    var fs = require("node:fs");
    var os2 = require("node:os");
    var path2 = require("node:path");
    var { newPet, levelInfo: levelInfo2 } = require_pet();
    var { openSave, nameOf } = require_pets();
    var NEEDS = ["food", "fun", "energy", "clean"];
    var whole = (n) => Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    var toFile = ({ current: current2, pets: pets2 }) => JSON.stringify({ type: "deck-pet", version: 2, current: current2, pets: pets2 }, null, 2);
    function cleanPet(from, now) {
      if (![...NEEDS, "updated"].every((key) => Number.isFinite(from[key]))) return null;
      if (from.xp !== void 0 && !(Number.isFinite(from.xp) && from.xp >= 0)) return null;
      const pet2 = { ...newPet(now), asleep: from.asleep === true, xp: whole(from.xp), best: whole(from.best) };
      for (const key of NEEDS) pet2[key] = Math.max(5, Math.min(100, from[key]));
      pet2.updated = Math.min(now, Math.max(0, from.updated));
      if (typeof from.xpDay === "string" && from.xpDay.length <= 10) Object.assign(pet2, { xpDay: from.xpDay, xpToday: whole(from.xpToday) });
      return pet2;
    }
    function fromFile2(text, now) {
      try {
        const data = JSON.parse(String(text).replace(/^\uFEFF/, ""));
        const home2 = openSave(data.type === "deck-pet" && data.version === 1 ? data.pet : data);
        const pets2 = Object.entries(home2.pets).map(([id, pet2]) => [id, /^[a-z]{1,20}$/.test(id) ? cleanPet(pet2, now) : null]);
        return pets2.length <= 50 && pets2.every(([, pet2]) => pet2) ? { current: home2.current, pets: Object.fromEntries(pets2) } : null;
      } catch {
        return null;
      }
    }
    var describe2 = ({ pets: pets2 }, only = Object.keys(pets2)) => only.filter((id) => pets2[id]).map((id) => ({ id, name: nameOf(id), level: levelInfo2(pets2[id].xp || 0).level, xp: pets2[id].xp || 0, best: pets2[id].best || 0 }));
    function desktop() {
      if (process.env.DECKPET_EXPORT_DIR) return Promise.resolve(process.env.DECKPET_EXPORT_DIR);
      return new Promise((resolve) => {
        execFile("powershell.exe", ["-NoProfile", "-Command", '[Console]::OutputEncoding=[Text.Encoding]::UTF8; [Environment]::GetFolderPath("Desktop")'], { windowsHide: true, timeout: 1e4 }, (error, out2) => {
          const found = error ? "" : out2.trim();
          resolve(found && fs.existsSync(found) ? found : os2.homedir());
        });
      });
    }
    async function exportPets2(home2) {
      const folder = await desktop();
      const [first, second] = describe2(home2);
      const name = second ? "my-deck-pets" : `${first.name.toLowerCase()}-level-${first.level}`;
      for (let i = 1; i < 1e3; i++) {
        const file = path2.join(folder, `${name}${i > 1 ? `-${i}` : ""}.deckpet`);
        try {
          fs.writeFileSync(file, toFile(home2), { flag: "wx" });
          return file;
        } catch (error) {
          if (error.code !== "EEXIST") throw error;
        }
      }
      throw new Error("too many exports");
    }
    module2.exports = { toFile, fromFile: fromFile2, describe: describe2, exportPets: exportPets2 };
  }
});

// src/music.js
var require_music = __commonJS({
  "src/music.js"(exports2, module2) {
    var { spawn, execFile } = require("node:child_process");
    var path2 = require("node:path");
    var readline = require("node:readline");
    var { danceTempo } = require_dance();
    var RESTART_MS = 5e3;
    var REST_MS = Number(process.env.DECKPET_MUSIC_REST_MS) || 6e4;
    var music2 = { playing: false, tempo: danceTempo() };
    var child = null;
    var wanted = false;
    var resting = null;
    var song = null;
    function spotify(...args) {
      const [file, before] = process.env.DECKPET_CLI ? [process.execPath, [process.env.DECKPET_CLI]] : [path2.join(process.env.APPDATA || "", "Spotify", "spotify_cli.exe"), []];
      return new Promise((resolve) => {
        execFile(file, [...before, ...args, "--format", "json"], { windowsHide: true, timeout: 1e4 }, (error, out2) => {
          try {
            resolve(error ? null : JSON.parse(out2));
          } catch {
            resolve(null);
          }
        });
      });
    }
    async function learnTempo(mine) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      const uri = (await spotify("now-playing"))?.currently_playing?.uri;
      if (mine !== song) return;
      if (/^spotify:episode:/.test(uri)) {
        music2.playing = false;
        return;
      }
      if (!/^spotify:track:[A-Za-z0-9]{10,40}$/.test(uri || "")) return;
      const fields = (await spotify("lookup", uri, "--fields", "bpm"))?.entities?.[0]?.metadata;
      if (mine === song && Array.isArray(fields)) music2.tempo = danceTempo(fields.find(({ field }) => field === "bpm")?.value);
    }
    function hear(line) {
      let news;
      try {
        news = JSON.parse(line);
      } catch {
        return;
      }
      const next = news?.playing === true ? `${news.song}` : null;
      if (next === song) return;
      song = next;
      music2.playing = next !== null;
      music2.tempo = danceTempo();
      if (next !== null) learnTempo(next);
    }
    function start() {
      const [file, args] = process.env.DECKPET_MUSIC ? [process.execPath, [process.env.DECKPET_MUSIC]] : ["powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", path2.join(__dirname, "music.ps1"), "-Parent", String(process.pid)]];
      const mine = spawn(file, args, { windowsHide: true, stdio: ["ignore", "pipe", "ignore"] });
      child = mine;
      let over = false;
      const ended = () => {
        if (over) return;
        over = true;
        if (child === mine) child = null;
        hear('{"playing":false}');
        if (wanted) setTimeout(() => {
          if (wanted && !child) start();
        }, RESTART_MS);
      };
      mine.on("error", ended);
      mine.on("exit", ended);
      readline.createInterface({ input: mine.stdout }).on("line", (line) => {
        if (child === mine) hear(line);
      });
    }
    function listen2(on, now) {
      if (on) {
        clearTimeout(resting);
        resting = null;
        wanted = true;
        if (!child) start();
      } else if (wanted && (now || !resting)) {
        clearTimeout(resting);
        resting = setTimeout(() => {
          resting = null;
          wanted = false;
          child?.kill();
        }, now ? 0 : REST_MS);
      }
    }
    module2.exports = { music: music2, listen: listen2 };
  }
});

// src/update.js
var require_update = __commonJS({
  "src/update.js"(exports2, module2) {
    var { execFile, spawn } = require("node:child_process");
    var crypto = require("node:crypto");
    var fs = require("node:fs");
    var path2 = require("node:path");
    var FOLDER = path2.join(__dirname, "..");
    var WORK = path2.join(FOLDER, "..", "..", "soalverse-updates", path2.basename(FOLDER));
    var LOOK_AGAIN_MS = 30 * 6e4;
    var MAX_BYTES = 2e7;
    var BY_HAND = "Nothing was changed. You can still download it from GitHub.";
    var readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    var parts = (version) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version || "")?.slice(1).map(Number);
    function isNewer(version, than) {
      const [a, b] = [parts(version), parts(than)];
      const at = a && b ? a.findIndex((n, i) => n !== b[i]) : -1;
      return at >= 0 && a[at] > b[at];
    }
    function deckApp() {
      if (process.env.DECK_APP) return Promise.resolve(JSON.parse(process.env.DECK_APP));
      return new Promise((resolve) => {
        execFile("powershell.exe", ["-NoProfile", "-Command", `[Console]::OutputEncoding=[Text.Encoding]::UTF8; (Get-Process -Id ${process.ppid}).Path`], { windowsHide: true, timeout: 1e4 }, (error, out2) => {
          const file = error ? "" : out2.trim();
          const owns = file && process.execPath.toLowerCase().startsWith(`${path2.dirname(file).toLowerCase()}${path2.sep}`);
          resolve(owns ? { pid: process.ppid, file } : null);
        });
      });
    }
    async function newest(repo) {
      const api = process.env.DECK_UPDATE_API || "https://api.github.com";
      const from = process.env.DECK_UPDATE_API || "https://github.com";
      const answer = await fetch(`${api}/repos/${repo}/releases/latest`, { headers: { accept: "application/vnd.github+json", "user-agent": "deck-plugin-updater" }, signal: AbortSignal.timeout(1e4) });
      if (!answer.ok) return null;
      const { tag_name: tag, assets = [] } = await answer.json();
      const file = assets.find(({ name }) => name === `${repo.split("/")[1]}.zip`);
      const sum = /^sha256:([0-9a-f]{64})$/.exec(file?.digest || "")?.[1];
      if (!parts(tag) || !sum || !file.browser_download_url.startsWith(`${from}/${repo}/releases/download/`)) return null;
      return { version: parts(tag).join("."), url: file.browser_download_url, sum };
    }
    async function download({ url, sum }) {
      const answer = await fetch(url, { headers: { "user-agent": "deck-plugin-updater" }, signal: AbortSignal.timeout(6e4) });
      if (!answer.ok || Number(answer.headers.get("content-length")) > MAX_BYTES) throw new Error("download");
      const data = Buffer.from(await answer.arrayBuffer());
      if (crypto.createHash("sha256").update(data).digest("hex") !== sum) throw new Error("damaged");
      return data;
    }
    var unzip = (zip, to) => new Promise((resolve, reject) => {
      execFile(path2.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe"), ["-xf", path2.basename(zip), "-C", path2.basename(to)], { cwd: path2.dirname(zip), windowsHide: true, timeout: 6e4 }, (error) => error ? reject(error) : resolve());
    });
    var actionsOf = ({ Actions }) => Actions.map(({ UUID }) => UUID);
    function isSafe(folder, version) {
      const manifest = readJson(path2.join(folder, "manifest.json"));
      const known = actionsOf(manifest);
      return manifest.Version === version && actionsOf(readJson(path2.join(FOLDER, "manifest.json"))).every((id) => known.includes(id)) && fs.existsSync(path2.join(folder, manifest.CodePath)) && manifest.Actions.every(({ PropertyInspectorPath: panel }) => !panel || fs.existsSync(path2.join(folder, panel)));
    }
    function updater2(repo, beforeUpdate = () => {
    }) {
      const { Version: version } = readJson(path2.join(FOLDER, "manifest.json"));
      let latest = null;
      let lookedAt = 0;
      let busy = false;
      async function look() {
        if (latest && Date.now() - lookedAt < LOOK_AGAIN_MS) return;
        try {
          latest = await newest(repo);
        } catch {
          latest = null;
        }
        lookedAt = Date.now();
      }
      async function status() {
        await look();
        let last = null;
        try {
          last = readJson(path2.join(WORK, "result.json"));
        } catch {
        }
        return { type: "update", version, latest: latest?.version || null, available: Boolean(latest && isNewer(latest.version, version)), failed: last && !last.ok && last.version === latest?.version ? last.reason : null };
      }
      async function install() {
        const failed = (reason) => ({ type: "update-failed", reason });
        await look();
        if (!latest || !isNewer(latest.version, version)) return status();
        const app = await deckApp();
        if (!app) return failed(`The deck software couldn't be found. ${BY_HAND}`);
        const fresh = path2.join(WORK, "new");
        try {
          const data = await download(latest);
          fs.rmSync(WORK, { recursive: true, force: true });
          fs.mkdirSync(fresh, { recursive: true });
          const zip = path2.join(WORK, "new.zip");
          fs.writeFileSync(zip, data);
          await unzip(zip, fresh);
          if (!isSafe(path2.join(fresh, path2.basename(FOLDER)), latest.version)) throw new Error("unsafe");
        } catch (error) {
          return failed(`${error.message === "damaged" || error.message === "unsafe" ? "The new version didn't pass its checks." : "The new version couldn't be downloaded."} ${BY_HAND}`);
        }
        try {
          beforeUpdate();
          const script = path2.join(WORK, "swap.js");
          fs.copyFileSync(path2.join(__dirname, "swap.js"), script);
          fs.writeFileSync(path2.join(WORK, "waiting"), latest.version);
          spawn(process.execPath, [script, JSON.stringify({ folder: FOLDER, work: WORK, version: latest.version, app })], { cwd: WORK, detached: true, stdio: "ignore", windowsHide: true }).unref();
        } catch {
          return failed(`The update couldn't be started. ${BY_HAND}`);
        }
        return { type: "updating", version: latest.version };
      }
      return {
        async answer(type) {
          if (type === "update-status") return status();
          if (type !== "update-install" || busy) return null;
          busy = true;
          const reply = await install();
          busy = reply.type === "updating";
          return reply;
        },
        // Call once the deck has let us in. After an update, this is how swap.js knows the new version works.
        started() {
          setTimeout(() => {
            try {
              if (fs.readFileSync(path2.join(WORK, "waiting"), "utf8") === version) fs.writeFileSync(path2.join(WORK, "started"), version);
            } catch {
            }
          }, 2e3);
        }
      };
    }
    module2.exports = { updater: updater2, isNewer, deckApp };
  }
});

// src/fill.js
var require_fill = __commonJS({
  "src/fill.js"(exports2, module2) {
    var { spawn } = require("node:child_process");
    var crypto = require("node:crypto");
    var fs = require("node:fs");
    var path2 = require("node:path");
    var { deckApp } = require_update();
    var TILE2 = "com.soalverse.deckpet.tile";
    var NEEDS_ROOM = "This key becomes the middle of the pet, so it needs a key on every side. Move it to the middle row, away from the left and right edges.";
    function block(at, size) {
      if (!at || !Number.isInteger(at.column) || !Number.isInteger(at.row)) return null;
      if (at.column < 1 || at.row < 1 || at.column > size.columns - 2 || at.row > size.rows - 2) return null;
      return [-1, 0, 1].flatMap((y) => [-1, 0, 1].map((x) => `${at.column + x},${at.row + y}`));
    }
    function offer2(at, tiles2, size) {
      const spots = block(at, size);
      const placed = [...tiles2].map((tile) => `${tile?.column},${tile?.row}`);
      if (placed.length >= 9) return null;
      if (!spots) return { reason: NEEDS_ROOM };
      if (placed.some((spot) => !spots.includes(spot))) return { reason: "Some other Deck Pet (3x3) keys are too far from this one. Remove them, or click the key in the middle of the pet." };
      return { missing: 9 - placed.length };
    }
    var newId = () => [8, 4, 4, 4, 12].map((n) => Array.from({ length: n }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[crypto.randomInt(36)]).join("")).join("-");
    function fillLayout(layout, mark, size) {
      const [spot, middle] = Object.entries(layout.Actions || {}).find(([, key]) => key?.UUID === TILE2 && key.Settings?.fill === mark) || [];
      if (!middle) return { lost: true };
      const [column, row] = spot.split(",").map(Number);
      const spots = block({ column, row }, size);
      if (!spots) return { lost: true };
      const busy = spots.filter((at) => layout.Actions[at] && layout.Actions[at].UUID !== TILE2).length;
      if (busy) return { busy };
      const Actions = { ...layout.Actions };
      for (const at of spots) if (!Actions[at]) Actions[at] = { ...middle, ActionID: newId(), Settings: {} };
      Actions[spot] = { ...middle, Settings: {} };
      return { layout: { ...layout, Actions } };
    }
    var read = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
    function findLayout(folder, mark) {
      for (const entry of fs.readdirSync(folder, { recursive: true })) {
        if (path2.basename(entry) !== "manifest.json") continue;
        const file = path2.join(folder, entry);
        try {
          if (Object.values(read(file).Actions || {}).some((key) => key?.Settings?.fill === mark)) return file;
        } catch {
        }
      }
      return null;
    }
    async function fillAround2(mark, size, backup) {
      const folder = process.env.DECKPET_LAYOUTS || path2.join(__dirname, "..", "..", "..", "profiles");
      let file = null;
      for (let tries = 0; !file && tries < 20; tries++) {
        await new Promise((resolve) => setTimeout(resolve, 250));
        try {
          file = findLayout(folder, mark);
        } catch {
        }
      }
      const app = file && await deckApp();
      if (!app) return "Control Deck's layout couldn't be read, so nothing was changed. You can still drag the keys on one by one.";
      const { busy, lost } = fillLayout(read(file), mark, size);
      if (busy) return `${busy === 1 ? "1 of the keys around this one is" : `${busy} of the keys around this one are`} in use. Move ${busy === 1 ? "it" : "them"} first, then try again. Nothing was changed.`;
      if (lost) return NEEDS_ROOM;
      spawn(process.execPath, [path2.join(__dirname, "fill-in.js"), JSON.stringify({ file, mark, size, backup, app })], { detached: true, stdio: "ignore", windowsHide: true }).unref();
      return null;
    }
    module2.exports = { offer: offer2, fillLayout, findLayout, fillAround: fillAround2, read, TILE: TILE2 };
  }
});

// src/index.js
var os = require("node:os");
var path = require("node:path");
var WebSocket = require_ws();
var { advance, act, finishGame, levelInfo, wants, mostNeeded, mood, isNight } = require_pet();
var { Canvas } = require_canvas();
var { ROLES, TILE, ZOOM_STEPS, drawStatsKey, drawZoomies, drawTile, drawScene, drawGame, drawControl, drawSwitch, sceneTile } = require_draw();
var { newGame, step, move } = require_game();
var { assignSlots } = require_layout();
var { loadSave, writeSave, writeSafely, keepCopy } = require_save();
var { fromFile, describe, exportPets } = require_transfer();
var { PETS, isKnown, wake, moveIn, onlyPet, switchTo, nextPet, firstFree } = require_pets();
var { music, listen } = require_music();
var { offer, fillAround } = require_fill();
var { updater } = require_update();
var SAVE_FILE = process.env.DECKPET_SAVE || path.join(os.homedir(), ".deckpet.json");
var SWITCH_ACTION = "com.soalverse.deckpet.switch";
var SINGLE_ACTION = "com.soalverse.deckpet.single";
var TICK_MS = 125;
var IDLE_AFTER_MS = Number(process.env.DECKPET_IDLE_MS) || 45e3;
var REACTION_FRAMES = 8;
var PARTY_FRAMES = 16;
var TALK_FRAMES = 14;
var CATNIP_REST_MS = 5 * 6e4;
var arg = (name) => process.argv[process.argv.indexOf(name) + 1];
var ws = new WebSocket(`ws://127.0.0.1:${arg("-port")}`);
var saved = loadSave(SAVE_FILE);
var { current, pets } = moveIn(saved, Date.now());
var mayDance = saved?.dance !== false;
var pet = pets[current];
var home = () => ({ current, pets: { ...pets, [current]: pet }, out: out(), ...!mayDance && { dance: false } });
var save = () => writeSave(SAVE_FILE, home());
var updates = updater("soalverse/deck-pet", () => writeSafely(path.join(path.dirname(SAVE_FILE), ".deckpet-before-update.json"), JSON.stringify(home())));
var tiles = /* @__PURE__ */ new Map();
var filling = false;
var deckSize = { columns: 5, rows: 3 };
try {
  deckSize = JSON.parse(arg("-info")).devices[0].size || deckSize;
} catch {
}
var slots = /* @__PURE__ */ new Map();
var switches = /* @__PURE__ */ new Set();
var singles = /* @__PURE__ */ new Map();
var minis = /* @__PURE__ */ new Map();
var lastImage = /* @__PURE__ */ new Map();
var frame = 0;
var lastTouch = Date.now();
var reaction = "hello";
var reactionEnds = REACTION_FRAMES;
var shownLevel = levelInfo(pet.xp).level;
var game = null;
var statsOpen = false;
var roamStart = 0;
var zoomStart = 0;
var gameOverAt = 0;
var lastTick = Date.now();
var ticks = 0;
var beat = 0;
var dancing = () => mayDance && music.playing;
var out = () => [.../* @__PURE__ */ new Set([...tiles.size ? [current] : [], ...singles.values()])];
var getPet = (id) => id === current ? pet : pets[id];
function setPet(id, next) {
  if (id === current) pet = next;
  else pets = { ...pets, [id]: next };
}
function rearrange(change) {
  const now = Date.now();
  const before = out();
  change();
  const after = out();
  const left = before.filter((id) => !after.includes(id));
  const arrived = after.filter((id) => !before.includes(id));
  for (const id of left) {
    setPet(id, advance(getPet(id), now));
    minis.delete(id);
  }
  for (const id of arrived) setPet(id, wake(getPet(id), now));
  if (left.length || arrived.length) save();
  listen(mayDance && after.length > 0);
}
function mini(id) {
  if (!minis.has(id)) minis.set(id, { reaction: "hello", ends: frame + REACTION_FRAMES, level: levelInfo(getPet(id).xp).level, touched: Date.now() });
  return minis.get(id);
}
function react(name) {
  reaction = name;
  reactionEnds = frame + REACTION_FRAMES;
}
var controls = () => game.over ? ["quit", "again", null] : ["left", "quit", "right"];
function endGame() {
  if (!game.over) pet = finishGame(pet, game.score);
  game = null;
  react("hello");
  save();
}
function bringOut(next, now) {
  ({ current, pets } = next);
  pet = pets[current];
  game = null;
  statsOpen = false;
  roamStart = 0;
  zoomStart = 0;
  shownLevel = levelInfo(pet.xp).level;
  lastTouch = now;
  react("hello");
}
function pressSwitch() {
  const now = Date.now();
  if (game) endGame();
  bringOut(switchTo(home(), nextPet(current), now), now);
  save();
}
function pressSingle(context) {
  const now = Date.now();
  const id = singles.get(context);
  const result = act(advance(getPet(id), now), mostNeeded(getPet(id)));
  setPet(id, result.pet);
  Object.assign(mini(id), { reaction: result.reaction, ends: frame + REACTION_FRAMES, touched: now });
  if (id === current) lastTouch = now;
  save();
}
function chooseSingle(context, id) {
  rearrange(() => singles.set(context, id));
  minis.delete(id);
  ws.send(JSON.stringify({ event: "setSettings", context, payload: { pet: id } }));
}
function pressInGame(slot) {
  if (game.over && Date.now() - gameOverAt < 1e3) return;
  const control = controls()[slot - 6];
  if (control === "quit") endGame();
  else if (control === "again") startGame();
  else if (control) game = move(game, control === "left" ? -1 : 1);
  draw();
}
function startGame() {
  const result = act(advance(pet, Date.now()), "game");
  pet = result.pet;
  if (result.reaction === "tired") {
    game = null;
    react("tired");
    return;
  }
  game = newGame();
  lastTick = Date.now();
  save();
}
function press(context) {
  const slot = slots.get(context);
  const role = ROLES[slot];
  if (!role) return;
  const now = Date.now();
  if (game) {
    lastTouch = now;
    pressInGame(slot);
    return;
  }
  if (zoomStart) {
    if (now - zoomStart > 1e3) {
      zoomStart = 0;
      lastTouch = now;
    }
    return;
  }
  if (roamStart && slots.size > 1) {
    roamStart = 0;
    lastTouch = now;
    statsOpen = role === "stats";
    return;
  }
  if (statsOpen && slots.size > 1) {
    statsOpen = false;
    lastTouch = now;
    return;
  }
  if (slots.size === 1) {
    lastTouch = now;
    const result2 = act(advance(pet, now), mostNeeded(pet));
    pet = result2.pet;
    react(result2.reaction);
    save();
    return;
  }
  lastTouch = now;
  if (role === "game") {
    startGame();
    return;
  }
  if (role === "talk") {
    pet = { ...advance(pet, now), meals: 0 };
    reaction = "talk";
    reactionEnds = frame + TALK_FRAMES;
    save();
    return;
  }
  if (role === "catnip") {
    if (now - (pet.catnipAt || 0) < CATNIP_REST_MS) return;
    pet = { ...act(advance(pet, now), "catnip").pet, catnipAt: now };
    zoomStart = now;
    save();
    return;
  }
  if (role === "stats") {
    roamStart = now;
    return;
  }
  const result = act(advance(pet, now), role === "pal" ? "pet" : role);
  pet = result.pet;
  react(result.reaction);
  save();
}
async function fillIn(key) {
  if (filling || !offer(tiles.get(key), tiles.values(), deckSize)?.missing) return null;
  filling = true;
  save();
  const mark = `fill-${Date.now()}`;
  const mind = (payload) => ws.send(JSON.stringify({ event: "setSettings", context: key, payload }));
  mind({ fill: mark });
  let reason;
  try {
    reason = await fillAround(mark, deckSize, path.join(path.dirname(SAVE_FILE), ".deckpet-layout-before.json"));
  } catch {
    reason = "That didn't work, and nothing was changed. You can still drag the keys on one by one.";
  }
  if (!reason) return { type: "filling" };
  filling = false;
  mind({});
  return { type: "failed", reason };
}
async function answerPanel({ type, text, key, pet: chosen, on } = {}) {
  if (type?.startsWith?.("update-")) return updates.answer(type);
  const now = Date.now();
  if (type === "dance" && typeof on === "boolean") {
    mayDance = on;
    save();
    listen(on && out().length > 0, true);
  }
  if (type === "choose" && singles.has(key) && isKnown(chosen)) chooseSingle(key, chosen);
  if (type === "fill" && tiles.has(key)) return fillIn(key);
  if (type === "status" || type === "choose" || type === "dance") {
    const lives = singles.get(key);
    return { type: "status", pets: describe(home(), lives && [lives]), saved: describe(home()), dance: mayDance, ...tiles.has(key) && { fill: offer(tiles.get(key), tiles.values(), deckSize) }, ...lives && { lives, choices: PETS } };
  }
  if (type === "export") {
    if (chosen && !Object.hasOwn(home().pets, chosen)) return { type: "failed", reason: "That pet hasn't been out yet, so there's nothing to export." };
    try {
      return { type: "exported", file: await exportPets(chosen ? onlyPet(home(), chosen, now) : moveIn(home(), now)) };
    } catch {
      return { type: "failed", reason: "The file couldn't be saved. Is the drive full?" };
    }
  }
  if (type !== "check" && type !== "import") return null;
  const incoming = fromFile(text, now);
  if (!incoming) return { type: "failed", reason: "That file isn't a Deck Pet export, or it's damaged. Nothing was changed." };
  if (type === "check") return { type: "checked", pets: describe(incoming), replaced: describe(home(), Object.keys(incoming.pets)) };
  let kept;
  try {
    kept = keepCopy(SAVE_FILE, home(), now);
  } catch {
    return { type: "failed", reason: "Your current pets couldn't be backed up, so nothing was changed." };
  }
  bringOut(moveIn({ current: incoming.current, pets: { ...home().pets, ...incoming.pets } }, now), now);
  for (const id of singles.values()) if (id !== current && incoming.pets[id]) setPet(id, wake(getPet(id), now));
  minis.clear();
  writeSave(SAVE_FILE, home(), now, true);
  return { type: "imported", pets: describe(home()), kept };
}
function tick() {
  if (!(tiles.size || switches.size || singles.size) || ws.readyState !== WebSocket.OPEN) return;
  ticks++;
  const now = Date.now();
  if (game) {
    const wasOver = game.over;
    game = step(game, Math.min(0.3, (now - lastTick) / 1e3));
    if (game.over && !wasOver) {
      gameOverAt = now;
      pet = finishGame(pet, game.score);
      save();
    }
    if (now - lastTouch >= IDLE_AFTER_MS) endGame();
  }
  beat = dancing() ? beat + Math.min(300, now - lastTick) * music.tempo / 6e4 : 0;
  lastTick = now;
  if (zoomStart && now - zoomStart >= ZOOM_STEPS * TICK_MS) {
    zoomStart = 0;
    lastTouch = now;
    react("hello");
  }
  if (ticks % 2 && !game && !zoomStart && !roamStart && !dancing()) return;
  if (ticks % 2 === 0) frame++;
  draw();
}
function settle(pet2, touched, now) {
  if (now - touched < IDLE_AFTER_MS) return pet2;
  const night = isNight(new Date(now));
  if (!pet2.asleep && (night && !dancing() || pet2.energy < 15)) return { ...advance(pet2, now), asleep: true };
  if (pet2.asleep && !night && pet2.energy > 95) return { ...advance(pet2, now), asleep: false };
  return pet2;
}
function drawSingle(id, now) {
  const doing = mini(id);
  if (!(tiles.size && id === current)) setPet(id, settle(getPet(id), doing.touched, now));
  const pet2 = getPet(id);
  if (doing.reaction && frame >= doing.ends) doing.reaction = null;
  const { level } = levelInfo(pet2.xp);
  if (level > doing.level) Object.assign(doing, { level, reaction: "levelup", ends: frame + PARTY_FRAMES });
  return drawTile("pal", { id, pet: pet2, mood: mood(pet2), reaction: doing.reaction, dirty: pet2.clean < 35, level, ...dancing() && { dance: beat } }, frame);
}
function draw() {
  const now = Date.now();
  if (frame % 240 === 0 && ticks % 2 === 0) {
    for (const id of out()) setPet(id, advance(getPet(id), now));
    save();
  }
  if (reaction && frame >= reactionEnds) reaction = null;
  if (tiles.size) pet = settle(pet, lastTouch, now);
  const { level } = levelInfo(pet.xp);
  if (level > shownLevel && !game) {
    shownLevel = level;
    reaction = "levelup";
    reactionEnds = frame + PARTY_FRAMES;
  }
  const state = { id: current, pet, mood: mood(pet), reaction, dirty: pet.clean < 35, level, ...dancing() && { dance: beat }, roaming: Boolean(roamStart), want: reaction === "talk" ? wants(pet) : null, catnipWait: Math.max(0, Math.ceil(((pet.catnipAt || 0) + CATNIP_REST_MS - now) / 6e4)) };
  const bigScene = slots.size > 1 && (roamStart || reaction === "levelup");
  const zooming = zoomStart && slots.size > 1;
  const scene = game ? drawGame(game, pet.best || 0, frame, current) : zooming ? drawZoomies(state, Math.floor((now - zoomStart) / TICK_MS)) : bigScene && drawScene(state, frame, roamStart ? Math.floor((now - roamStart) / TICK_MS) : 0);
  const show = (context, canvas) => {
    const image = `data:image/png;base64,${canvas.png(3).toString("base64")}`;
    if (lastImage.get(context) === image) return;
    lastImage.set(context, image);
    ws.send(JSON.stringify({ event: "setImage", context, payload: { target: 0, image } }));
  };
  for (const context of switches) show(context, drawSwitch(nextPet(current)));
  if (ticks % 2 === 0 || dancing()) for (const [context, id] of singles) show(context, drawSingle(id, now));
  for (const [context, slot] of slots) {
    let canvas;
    if (game && slot > 5) canvas = controls()[slot - 6] ? drawControl(controls()[slot - 6]) : new Canvas(TILE, TILE);
    else if (statsOpen && !scene) canvas = drawStatsKey(slot, pet, current);
    else canvas = scene ? sceneTile(scene, slot) : drawTile(ROLES[slot], state, frame);
    show(context, canvas);
  }
}
ws.on("open", () => {
  ws.send(JSON.stringify({ event: arg("-registerEvent"), uuid: arg("-pluginUUID") }));
  updates.started();
});
ws.on("message", (raw) => {
  const { event, action, context, payload } = JSON.parse(raw.toString());
  if (event === "willAppear") {
    if (action === SWITCH_ACTION) switches.add(context);
    else if (action === SINGLE_ACTION) {
      const lives = payload?.settings?.pet;
      if (isKnown(lives)) rearrange(() => singles.set(context, lives));
      else if (!singles.has(context)) chooseSingle(context, firstFree(out()));
    } else {
      rearrange(() => tiles.set(context, payload?.coordinates));
      if (payload?.settings?.fill && !filling) ws.send(JSON.stringify({ event: "setSettings", context, payload: {} }));
    }
    lastImage.delete(context);
    slots = assignSlots(tiles);
  } else if (event === "willDisappear") {
    switches.delete(context);
    rearrange(() => {
      tiles.delete(context);
      singles.delete(context);
    });
    lastImage.delete(context);
    slots = assignSlots(tiles);
  } else if (event === "keyDown") {
    if (switches.has(context)) pressSwitch();
    else if (singles.has(context)) pressSingle(context);
    else press(context);
  } else if (event === "sendToPlugin") {
    answerPanel(payload).then((reply) => reply && ws.send(JSON.stringify({ event: "sendToPropertyInspector", action, context, payload: reply })));
  }
});
ws.on("close", () => {
  save();
  process.exit();
});
ws.on("error", () => process.exit(1));
setInterval(tick, TICK_MS);
