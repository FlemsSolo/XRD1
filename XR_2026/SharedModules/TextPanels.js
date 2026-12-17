import * as THREE from 'three';

class TextPanel
  {
  constructor(SizeX, SizeY, TextSize, PlaneScale) 
    {
    this.TPCanSizeX = SizeX ;
    this.TPCanSizeY = SizeY ;
    this.TPCanvas = document.createElement('canvas');
    this.TPCanvasTexture = new THREE.CanvasTexture(this.TPCanvas);
    this.TPCanvas.width = SizeX ;
    this.TPCanvas.height = SizeY ;
    this.TPctx = this.TPCanvas.getContext('2d');
    this.TPTextSize = TextSize;
          
    this.TPctx.font = TextSize + "px Sans";
    this.TPctx.fillStyle = 'black';
    this.TPctx.fillRect(0, 0, SizeX, SizeY);
    this.TPctx.fillStyle = 'white';
    
    this.XYratio = SizeX / SizeY ;
    this.PlaneScale = PlaneScale ;

    const geometryTP = new THREE.PlaneGeometry( this.PlaneScale, this.PlaneScale / this.XYratio );
    const materialTP = new THREE.MeshBasicMaterial({
          map: this.TPCanvasTexture, 
          side: THREE.FrontSide,
          //blending: THREE.AdditiveBlending,
          //color: 0x000000,
          opacity: 0.5,
          transparent: true
          });
    
    this.Plane = new THREE.Mesh( geometryTP, materialTP );
    }
                                      
  TPwriteText(text, TextPosi, ClearPrev) 
    {
    if (ClearPrev)
      {
      this.TPctx.fillStyle = 'black';
      this.TPctx.fillRect(0, 0, this.TPCanSizeX, this.TPCanSizeY);
      this.TPctx.fillStyle = 'white';
      }
        
    if (typeof text !== 'string') 
      {
      const WhiteSpace = 2 ;
      text = JSON.stringify(text, null, WhiteSpace);
      }
        
    text.split('\n')
        .forEach((str, i) => this.TPctx.fillText(str, TextPosi.getComponent(0), TextPosi.getComponent(1) + (i+1) * this.TPTextSize));
        
    this.TPCanvasTexture.needsUpdate = true;
    }
  }

class NameTagPanel 
  {
  //#values; // Private

  constructor(SizeX, SizeY, TextSize, PlaneScale) 
    {
    this.ONCanSizeX = SizeX ;
    this.ONCanSizeY = SizeY ;
    this.ONCanvas = document.createElement('canvas');
    this.ONCanvasTexture = new THREE.CanvasTexture(this.ONCanvas);
    this.ONCanvas.width = SizeX ;
    this.ONCanvas.height = SizeY ;
    this.ONctx = this.ONCanvas.getContext('2d');
    this.ONTextSize = TextSize;
          
    this.ONctx.font = TextSize + "px Sans";
    this.ONctx.fillStyle = 'white';
    this.ONctx.textBaseline = 'middle';
    this.ONctx.textAlign = 'center';
    
    this.XYratio = SizeX / SizeY ;
    this.PlaneScale = PlaneScale ;

    // Plane Has ONCanvasTexture As A TextureMap ------------------------
    
    const ONgeometry = new THREE.PlaneGeometry( this.PlaneScale, this.PlaneScale / this.XYratio );
    const ONmaterial = new THREE.MeshBasicMaterial({
          map: this.ONCanvasTexture, 
          side: THREE.DoubleSide,
          //blending: THREE.AdditiveBlending,
          //color: 0x000000,
          opacity: 0.5,
          transparent: true
          });
    
    this.Plane = new THREE.Mesh( ONgeometry, ONmaterial );
    }

  ONwriteText(ONobj) 
    {//console.log("ONwriteText", ONobj) ;
    //ONctx.clearRect(0, 0, ONCanSizeX, ONCanSizeY); 
    this.ONctx.fillStyle = 'black';
    this.ONctx.fillRect(0, 0, this.ONCanSizeX, this.ONCanSizeY);
    this.ONctx.fillStyle = 'white';
        
    let text = ONobj.userData.MathName ;
        
    if (typeof text !== 'string') 
      {
      const WhiteSpace = 2 ;
      text = JSON.stringify(text, null, WhiteSpace);
      }
        
    // Draw The Text Centered On The Canvas ( ONctx.fillText() )
    text.split('\n')
        .forEach((str, i) => this.ONctx.
        fillText(str, 0.5 * this.ONCanSizeX, 0.5 * this.ONCanSizeY));
        
    const PlaneY = 1.5 * ONobj.userData.BBoxSize.y ; //.getComponent(1) ;
    //console.log("PlaneY",PlaneY);
  
    // Position Name Tag Console
    this.Plane.position.set(0, PlaneY, -0.1) ; //console.log("ONobj.position ", ONobj.position) ;
        
    this.ONCanvasTexture.needsUpdate = true;
    }
  }

// -------------------------------------------------------------------------
// Text Panel On XR_Ctrl1  -------------------------------------------------

/*GlobsTPConsolePlane = new TextPanel(1024, 1024, 80, 0.3) ;
    
Globs.TPConsolePlane.Plane.renderOrder = 1;
Globs.TPConsolePlane.Plane.position.set(0, 0.5 * 0.3, -0.1);
Globs.TPConsolePlane.Plane.rotation.set(-Globs.QuarterPi, 0, 0);

Globs.XR_Ctrl1.add( Globs.TPConsolePlane.Plane ) ; // Add consolePlane to XR_Ctrl1

Globs.TPConsolePlane.TPwriteText('Welcome', new THREE.Vector2( 10, 10 ), false) ;*/
      
// -------------------------------------------------------------------------   
export { TextPanel, NameTagPanel } ;