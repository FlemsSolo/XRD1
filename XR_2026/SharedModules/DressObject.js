import * as THREE from 'three';
//import * as SkeletonUtils from 'three/jsm/utils/SkeletonUtils.js';

import { Globs } from 'Shared/Globs.js';

const BBoxOpacity = 0.04 ; 

// --------------------------------------------------------------------------------
// DressObject Class ----------------------------------------------------------------

function 
DressObject(sceneID, LoadedGLTF, Rota, Scale, Position, UserData = {})
  {
// Compute BBCube For The WHOLE Scene and Set Shadow Cast / Recieve
//  For The Child Objects
  //console.log("GltfData.scene", JSON.parse(JSON.stringify(LoadedGLTF.scene))) ;
      
  const TheScene = LoadedGLTF.scene.clone() ;
  
  //TheScene.castShadow = true;
  //TheScene.receiveShadow = true;

  // Scale To GlobalScale Level
  Scale = Scale.clone().multiplyScalar(Globs.GlobalScale) ; 
  Position.multiplyScalar(Globs.GlobalScale) ;

  if (LoadedGLTF.animations.length > 0)
    {
    const mixer = new THREE.AnimationMixer( TheScene );
    mixer.clipAction( LoadedGLTF.animations[ 0 ] ).setDuration( 1 ).play();
    Globs.mixers.push( mixer );
    }

  /*LoadedGLTF.scene.traverse ( function ( child )
    {
    if ( child.isTHREE.Mesh )
        {
        child.castShadow = true;
        child.receiveShadow = true;
        }
    });*/
  
  // Find The BBox Encompassing The Whole Scene
  let BBox = Globs.ApplyBBox(TheScene) ; // BBox Computed Here !
    
  const geometry = new THREE.BoxGeometry( 1, 1, 1 );
  const material = new THREE.MeshStandardMaterial( {color: 0x000000, opacity: BBoxOpacity, transparent: true} );
  const BBCube = new THREE.Mesh( geometry, material );

  BBCube.name = "BBCube"+sceneID ;
        
  // Set Specific userData Properties Of This Object    
  Object.entries(UserData).forEach(([key, value]) => 
    {
    BBCube.userData[key] = value ; //console.log(`${key}: ${value}`)
    });

  if (BBCube.userData.BBoxMin !== undefined)
    {
    BBox = new THREE.Box3() ;     
    BBox.min = BBCube.userData.BBoxMin.clone() ;
    BBox.max = BBCube.userData.BBoxMax.clone() ;
    }

  //TheScene.setRotationFromEuler(Rota);
  TheScene.scale.multiply(Scale);        
      
  //TheScene.updateMatrixWorld( true ) ;

  const BBoxVec = "( "+(BBox.max.x - BBox.min.x)+", "+(BBox.max.y - BBox.min.y)+", "+(BBox.max.z - BBox.min.z)+" )" ;
  //console.log("BBoxVec"+sceneID, BBoxVec ) ;

  const cBBox = TheScene.children[0].geometry.boundingBox ;
  const cBBoxVec = "( "+(cBBox.max.x - cBBox.min.x)+", "+(cBBox.max.y - cBBox.min.y)+", "+(cBBox.max.z - cBBox.min.z)+" )" ;
  //console.log("cBBoxVec"+sceneID, cBBoxVec ) ;
      
  // BoxHelper object ------------------------------------------------------
    
  const HelperBB = BBox ; // GltfModel.geometry.boundingBox ; // NB! Point To GLTF Model
    
  const HelperBBOffset = new THREE.Vector3()
        .addVectors(HelperBB.max, HelperBB.min)
        .multiplyScalar(0.5).multiply(Scale) ;
    
  const HelperBBScale = new THREE.Vector3()
        .subVectors(HelperBB.max, HelperBB.min) ;
    
  const ScaleHBBPosi = new THREE.Vector3()
        .copy(HelperBBScale).multiplyScalar(0.5) ;
      
  // WireframeGeometry object ------------------------------------------------
    
  const geo = new THREE.BoxGeometry( 1, 1, 1 );
  const wir = new THREE.WireframeGeometry( geo );

  const line = new THREE.LineSegments( wir );
  line.material.depthTest = true;
  line.material.opacity = 0.5;
  line.material.transparent = true;  

  line.scale.copy(HelperBBScale).multiply(Scale) ;
  line.position.add(HelperBBOffset) ;
  line.geometry.computeBoundingBox() ;
  line.name = "Wireframe"+sceneID ;
      
  // BBCube object ------------------------------------------------
      
  let BBoxScale = new THREE.Vector3().subVectors(BBox.max, BBox.min).multiply(Scale) ;

  const ScaleVect = new THREE.Vector3(1, 1, 1).multiply(HelperBBScale).multiply(Scale) ;
  BBCube.geometry.scale(ScaleVect.x, ScaleVect.y, ScaleVect.z) ;
  //BBCube.geometry.scale.multiply(HelperBBScale).multiply(Scale) ; //console.log("BBCube.scale", BBCube.scale) ; 
  //BBCube.scale.multiplyScalar(20) ;
  //BBCube.position.add(HelperBBOffset) ;
  const TransVect = new THREE.Vector3().add(HelperBBOffset) ;
  BBCube.geometry.translate(TransVect.x, TransVect.y, TransVect.z)
    
  BBCube.geometry.computeBoundingBox() ;
    
  Globs.ApplyMatrix(BBCube) ;
  
  if (BBCube.userData.Selectable === undefined) // Back Compatible
    BBCube.userData.Selectable = true ;
  else if (BBCube.userData.Selectable === false)
    Globs.NonClickableObjects.push(BBCube) ;

  BBCube.userData.BBoxSize = new THREE.Vector3().copy(BBoxScale) ; 
    
  BBCube.userData.Helper = line ; //.clone() ;
  BBCube.userData.Helper.visible = false ;

  BBCube.material.opacity = 0.0 ;

  const Q1 = new THREE.Quaternion() ;
  BBCube.getWorldQuaternion(Q1) ;
  BBCube.userData.BaseOrient = Q1 ;
//console.log(BBCube.name+" ("+BBCube.userData['MathName']+")", BBCube) ; 
      
  // Add To The Groups ------------------------------------------------
    
  const HelperGroup = new THREE.Group() ; HelperGroup.name = "HelperGroup"+sceneID ;
  const ObjectGroup = new THREE.Group() ; ObjectGroup.name = "ObjectGroup"+sceneID ;
    
  HelperGroup.add( line );
  ObjectGroup.add( TheScene );
    
  BBCube.add( HelperGroup );
  BBCube.add( ObjectGroup );

  BBCube.setRotationFromEuler(Rota);
  BBCube.position.add(Position) ;

  Globs.ModelGroup.add( BBCube );

  return BBCube ;
  } // End Of DressObject()

export { DressObject };
